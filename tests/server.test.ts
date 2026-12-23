import { betterAuth } from 'better-auth';
import { testUtils } from 'better-auth/plugins';
import { afterAll, expect, test } from 'vitest';
import { authOptions } from '#lib/server/auth-options.ts';
import { toItems, diff } from '#lib/items.ts';
import { defaultSettings, sampleContent } from '#lib/planner.ts';
import { syncPlanner } from '#lib/server/sync.ts';
import { limits, type Change, type SyncResponse } from '#lib/sync-types.ts';
import { person, pool } from './helpers.ts';
import { POST } from '../src/routes/api/sync/+server.ts';
import { POST as authRoute } from '../src/routes/api/auth/[...all]/+server.ts';

afterAll(() => pool.end());

const now = Date.now();
const note = (id: string, text: string, editedAt = now): Change => ({
	kind: 'note',
	id,
	data: { title: '', text, updated: 1 },
	editedAt
});
const gone = (id: string, editedAt = now): Change => ({ kind: 'note', id, data: null, editedAt });
const push = (user: string, changes: Change[], since = 0, clock = Date.now(), base = 0) =>
	syncPlanner(pool, user, { now: clock, base, since, changes });
const texts = ({ changes }: SyncResponse) =>
	Object.fromEntries(changes.map((c) => [c.id, (c.data as { text?: string } | null)?.text ?? null]));

// The same settings as the app, plus a way to sign in without Google
const testAuth = betterAuth({
	...authOptions,
	database: pool,
	baseURL: process.env.PLANNER_BETTER_AUTH_URL,
	secret: process.env.PLANNER_BETTER_AUTH_SECRET,
	plugins: [testUtils()]
});

async function cookies(userId: string) {
	const { test: helpers } = await testAuth.$context;
	return helpers.getAuthHeaders({ userId });
}

async function call(
	route: typeof POST,
	path: string,
	body: unknown,
	headers = new Headers(),
	type = 'application/json'
) {
	const all = new Headers(headers);
	all.set('content-type', type);
	all.set('origin', 'http://localhost:5173');
	const request = new Request(`http://localhost:5173${path}`, {
		method: 'POST',
		headers: all,
		body: typeof body === 'string' ? body : JSON.stringify(body)
	});
	try {
		return await route({ request } as Parameters<typeof POST>[0]);
	} catch (e) {
		return new Response(null, { status: (e as { status: number }).status });
	}
}
const sync = (body: unknown, headers?: Headers, type?: string) =>
	call(POST, '/api/sync', body, headers, type);

test('needs a session, and nothing is saved without one', async () => {
	const user = await person();
	const body = { user, now, base: 0, since: 0, changes: [note('a', 'x')] };
	expect((await sync(body)).status).toBe(401);
	const forged = new Headers({ cookie: 'better-auth.session_token=abc.def' });
	expect((await sync(body, forged)).status).toBe(401);
	expect((await pool.query('select 1 from item where user_id = $1', [user])).rowCount).toBe(0);
});

test('saves and returns items for whoever is signed in', async () => {
	const user = await person();
	const body = { user, now: Date.now(), base: 0, since: 0, changes: [note('a', 'x')] };
	const response = await sync(body, await cookies(user));
	expect(response.status).toBe(200);
	expect(texts(await response.json())).toEqual({ a: 'x' });
});

test('one person can’t reach the planner of another', async () => {
	const [ann, bob] = [await person(), await person()];
	await push(ann, [note('same', 'ann')]);
	// Bob's session with Ann's id in the request
	const body = { user: ann, now: Date.now(), base: 0, since: 0, changes: [gone('same')] };
	expect((await sync(body, await cookies(bob))).status).toBe(401);
	// The same item id in his own planner
	expect(texts(await push(bob, [note('same', 'bob', now + 1)]))).toEqual({ same: 'bob' });
	await push(bob, [gone('same', now + 2)]);
	expect(texts(await push(ann, []))).toEqual({ same: 'ann' });
});

test('refuses requests that make no sense', async () => {
	const user = await person();
	const headers = await cookies(user);
	const base = { user, now, base: 0, since: 0 };
	expect((await sync('{', headers)).status).toBe(400);
	expect((await sync({ ...base, changes: [note('a', '1'), note('a', '2')] }, headers)).status).toBe(400);
	expect((await sync({ ...base, changes: [{ ...note('a', '1'), kind: 'user' }] }, headers)).status).toBe(400);
	expect((await sync({ ...base, changes: [] }, headers, 'text/plain')).status).toBe(400);
	expect((await sync({ ...base, changes: [], more: 'x'.repeat(limits.request) }, headers)).status).toBe(413);
});

test('the newest edit wins, whichever arrives first', async () => {
	const user = await person();
	await push(user, [note('a', 'new', now - 1000), note('b', 'old', now - 5000)]);
	const second = await push(user, [note('a', 'old', now - 5000), note('b', 'new', now - 1000)]);
	expect(texts(second)).toEqual({ a: 'new', b: 'new' });
});

test('a wrong clock makes no difference', async () => {
	const user = await person();
	const day = 864e5;
	// Edited 10 seconds ago on a device that is a day ahead
	await push(user, [note('a', 'first', Date.now() + day - 10_000)], 0, Date.now() + day);
	// Edited just now on a device that is a day behind
	const result = await push(user, [note('a', 'second', Date.now() - day)], 0, Date.now() - day);
	expect(texts(result)).toEqual({ a: 'second' });
});

test('a change to the version a device has seen always wins, whatever the clocks say', async () => {
	const user = await person();
	const { rev } = await push(user, [note('a', 'first')]);
	const slowClock = Date.now() - 20_000;
	const result = await push(user, [note('a', 'second', slowClock)], rev, slowClock, rev);
	expect(texts(result)).toEqual({ a: 'second' });
	// Another device that only saw the first version, and changed it earlier
	expect(texts(await push(user, [note('a', 'third', slowClock - 1)], rev, slowClock, rev))).toEqual({ a: 'second' });
});

test('a change that lost comes back as it is saved, also when already seen', async () => {
	const user = await person();
	const { rev } = await push(user, [note('a', 'saved')]);
	const result = await push(user, [note('a', 'older', now - 9000)], rev);
	expect(texts(result)).toEqual({ a: 'saved' });
});

test('only sends what is new to a device', async () => {
	const user = await person();
	const { rev } = await push(user, [note('a', '1'), note('b', '1')]);
	expect((await push(user, [], rev)).changes).toEqual([]);
	await push(user, [gone('a', now + 1)], rev);
	expect(texts(await push(user, [], rev))).toEqual({ a: null });
	const { rows } = await pool.query(`select data from item where user_id = $1 and id = 'a'`, [user]);
	expect(rows).toEqual([{ data: null }]);
});

test('many devices at the same moment: no change is skipped', async () => {
	const user = await person();
	let seen = 0;
	const found = new Set<string>();
	const read = async () => {
		const result = await push(user, [], seen);
		seen = result.rev;
		for (const item of result.changes) found.add(item.id);
	};
	const writers = Array.from({ length: 40 }, (_, i) => push(user, [note(`n${i}`, 'x'), note(`m${i}`, 'x')]));
	let busy = true;
	const reading = (async () => {
		while (busy) await read();
	})();
	await Promise.all(writers);
	busy = false;
	await reading;
	await read();
	expect(found.size).toBe(80);
	const { rows } = await pool.query('select count(distinct rev)::int as n from item where user_id = $1', [user]);
	expect(rows[0].n).toBe(80);
});

test('one bad item is refused, the rest is saved', async () => {
	const user = await person();
	const result = await push(user, [
		note('good', 'x'),
		{ kind: 'note', id: 'bad', data: { title: 5 }, editedAt: now },
		{ kind: 'settings', id: 'other', data: defaultSettings, editedAt: now },
		{ kind: 'settings', id: 'settings', data: { ...defaultSettings, photo: 'https://example.com/a.png' }, editedAt: now },
		note('long', 'x'.repeat(limits.item))
	]);
	expect(texts(result)).toEqual({ good: 'x' });
	expect(result.refused).toEqual([
		{ kind: 'note', id: 'bad', reason: 'invalid' },
		{ kind: 'settings', id: 'other', reason: 'invalid' },
		{ kind: 'settings', id: 'settings', reason: 'invalid' },
		{ kind: 'note', id: 'long', reason: 'too-large' }
	]);
});

test('text the database can’t hold does not block syncing', async () => {
	const user = await person();
	const result = await push(user, [note('a', 'half \ud83d and zero \0 end'), note('b', '💪 “ok”')]);
	expect(texts(result)).toEqual({ a: 'half \ufffd and zero  end', b: '💪 “ok”' });
});

test('every kind of item survives the trip', async () => {
	const user = await person();
	const data = { ...sampleContent('2026-12-23'), settings: { ...defaultSettings, avatar: 'red' as const, photo: 'data:image/webp;base64,AAAA' } };
	data.tags = [...data.tags, { name: 'Garden & café', hue: 'teal' }];
	data.plans = [{ id: 'p1', title: 'Q1', statement: 'First freelance income', start: '2027-01-01', end: '2027-03-31', outcomes: [{ id: 'o1', text: 'Moved out', done: false }], parked: [{ id: 'k1', text: 'Compiler in Go' }] }];
	data.reviews = [{ id: 'r1', week: '2026-12-23', answers: ['a', 'b', 'c', 'd', 'e'], hours: 10.5, contacted: 5 }];
	data.goals[0].plan = 'p1';
	data.goals[0].milestones[0].phase = 'January';
	const items = diff(new Map(), toItems(data));
	const kinds = new Set(items.map((i) => i.kind));
	expect(kinds.size).toBe(19);
	const received = new Map<string, unknown>();
	for (let i = 0; i < items.length; i += limits.changes) {
		const batch = items.slice(i, i + limits.changes).map((item) => ({ ...item, editedAt: now }));
		const result = await push(user, batch);
		expect(result.refused).toEqual([]);
		for (const c of result.changes) received.set(`${c.kind}|${c.id}`, c.data);
	}
	expect(received).toEqual(new Map(items.map((i) => [`${i.kind}|${i.id}`, i.data])));
});

test('a planner larger than one answer arrives complete', async () => {
	const user = await person();
	// 40 of almost 95 KB, and then many small ones
	for (let i = 0; i < 40; i += 20) {
		await push(user, Array.from({ length: 20 }, (_, n) => note(`big${i + n}`, 'x'.repeat(94_000))));
	}
	for (let i = 0; i < 2100; i += 300) {
		await push(user, Array.from({ length: 300 }, (_, n) => note(`n${i + n}`, 'x')));
	}
	const found = new Set<string>();
	let answers = 0;
	let result: SyncResponse;
	let since = 0;
	do {
		result = await push(user, [], since);
		since = result.rev;
		answers++;
		expect(JSON.stringify(result).length).toBeLessThan(4_400_000);
		for (const item of result.changes) found.add(item.id);
	} while (result.more);
	expect(found.size).toBe(2140);
	expect(answers).toBeGreaterThan(1);
});

test('a full account refuses new items, but can still delete', async () => {
	const user = await person();
	const big = (n: number) => note(`n${n}`, 'x'.repeat(99_000));
	for (let i = 0; i < 40; i += 20) await push(user, Array.from({ length: 20 }, (_, n) => big(i + n)));
	const full = await push(user, [big(100), gone('n0', now + 1)]);
	expect(full.refused).toEqual([{ kind: 'note', id: 'n100', reason: 'full' }]);
	expect((await push(user, [big(100)])).refused).toEqual([]);
});

test('starts over when an older copy of the database was put back', async () => {
	const user = await person();
	await push(user, [note('a', 'x')]);
	const result = await push(user, [], 999);
	expect(texts(result)).toEqual({ a: 'x' });
	expect(result.rev).toBe(1);
});

test('deleting an account leaves nothing behind', async () => {
	const user = await person();
	const other = await person();
	await push(user, [note('a', 'x')]);
	await push(other, [note('a', 'x')]);
	const headers = await cookies(user);
	const response = await call(authRoute as typeof POST, '/api/auth/delete-user', {}, headers);
	expect(response.status).toBe(200);
	for (const [table, column] of [['item', 'user_id'], ['planner', 'user_id'], ['session', '"userId"'], ['"user"', 'id']]) {
		const { rowCount } = await pool.query(`select 1 from ${table} where ${column} = $1`, [user]);
		expect(rowCount, table).toBe(0);
	}
	expect(texts(await push(other, []))).toEqual({ a: 'x' });
	expect((await sync({ user, now, base: 0, since: 0, changes: [] }, headers)).status).toBe(401);
});

test('deleting needs a recent sign-in', async () => {
	const user = await person();
	const headers = await cookies(user);
	await pool.query(`update session set "createdAt" = now() - interval '2 days' where "userId" = $1`, [user]);
	const response = await call(authRoute as typeof POST, '/api/auth/delete-user', {}, headers);
	expect(response.status).toBe(400);
	expect((await response.json()).code).toBe('SESSION_EXPIRED');
});
