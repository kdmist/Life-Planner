import { afterAll, beforeEach, expect, test, vi } from 'vitest';
import { syncPlanner } from '#lib/server/sync.ts';
import type { SyncRequest } from '#lib/sync-types.ts';
import { person, pool } from './helpers.ts';

// Two devices, each with the real store, the real syncing and its own storage,
// against the real server code. Only the network and signing in are left out.

afterAll(() => pool.end());

let requests = 0;
let online = true;
/** How long a request takes to get to the server */
let delay = 0;
/** Runs while a request is under way */
let meanwhile = () => {};
beforeEach(() => {
	requests = 0;
	online = true;
	meanwhile = () => {};
});

const network = async (_url: unknown, init: RequestInit) => {
	requests++;
	if (!online) throw new TypeError('Failed to fetch');
	const { user, ...request } = JSON.parse(init.body as string) as SyncRequest;
	if (delay) await new Promise((done) => setTimeout(done, delay));
	const response = await syncPlanner(pool, user, request);
	meanwhile();
	return Response.json(response);
};

function storage() {
	const values = new Map<string, string>();
	return {
		getItem: (key: string) => values.get(key) ?? null,
		setItem: (key: string, value: string) => void values.set(key, value),
		removeItem: (key: string) => void values.delete(key),
		keys: () => [...values.keys()]
	};
}

async function open(store = storage()) {
	const use = () => {
		vi.stubGlobal('localStorage', store);
		vi.stubGlobal('fetch', network);
	};
	use();
	vi.resetModules();
	const { flushSync } = await import('svelte');
	const { planner, newId } = await import('#lib/store.svelte.ts');
	const { sync } = await import('#lib/sync.svelte.ts');
	flushSync();
	const device = {
		planner,
		sync,
		store,
		newId,
		/** Does something as this device */
		do<T>(action: () => T): T {
			use();
			const result = action();
			flushSync();
			return result;
		},
		run: () => (use(), sync.run()),
		signIn: async (id: string, name = 'Ann Lee') => {
			device.do(() => planner.signIn({ id, name, email: 'ann@example.com' }));
			await device.run();
		},
		tasks: () => planner.data.tasks.map((t) => t.text)
	};
	return device;
}

async function two() {
	const user = await person();
	const [a, b] = [await open(), await open()];
	await a.signIn(user);
	await b.signIn(user);
	return { a, b, user };
}
type Device = Awaited<ReturnType<typeof open>>;
const add = (d: Device, text: string, tag = 'Work') =>
	d.do(() => d.planner.addTask({ text, tag, due: d.planner.today }, tag === 'Work' ? undefined : { name: tag, hue: 'teal' }));

test('without an account nothing is sent, and the demo works as before', async () => {
	const a = await open();
	expect(a.tasks()).toHaveLength(16);
	expect(a.store.keys()).toEqual([]);
	add(a, 'Mine');
	await a.run();
	expect(requests).toBe(0);
	expect(a.store.keys()).toEqual(['life-planner:v1']);
	expect((await open(a.store)).tasks()).toContain('Mine');
});

test('Undo on the demo puts everything back exactly', async () => {
	const a = await open();
	const before = JSON.stringify(a.planner.data);
	const { planner } = a;
	const undo = () => a.do(() => planner.toast!.undo!());
	a.do(() => planner.deleteTasks(planner.data.tasks.slice(3, 9)));
	undo();
	a.do(() => planner.deleteHabit(planner.data.habits[1]));
	undo();
	a.do(() => planner.deleteGoal(planner.data.goals[0]));
	undo();
	a.do(() => planner.editTask(planner.data.tasks[2], { text: 'x', tag: 'Work' }));
	undo();
	a.do(() => planner.clearAll());
	undo();
	expect(JSON.stringify(a.planner.data)).toBe(before);
});

test('a new account starts empty and takes over the settings', async () => {
	const user = await person();
	const a = await open();
	a.do(() => (a.planner.data.settings.sky = 'dawn'));
	await a.signIn(user);
	await a.run();
	expect(a.tasks()).toEqual([]);
	expect(a.planner.data.settings).toEqual({ name: 'Ann', weekStart: 0, sky: 'dawn', theme: 'dark', currency: 'KES' });
	const b = await open();
	b.do(() => (b.planner.data.settings.name = 'Someone else'));
	await b.signIn(user);
	expect(b.planner.data.settings.name).toBe('Ann');
	expect(b.planner.data.settings.sky).toBe('dawn');
});

test('changes travel both ways, in the same order', async () => {
	const { a, b } = await two();
	add(a, 'One');
	add(a, 'Two', 'Garden');
	await a.run();
	await b.run();
	add(b, 'Three');
	b.do(() => b.planner.toggleTask(b.planner.data.tasks[0]));
	await b.run();
	await a.run();
	expect(a.tasks()).toEqual(['One', 'Two', 'Three']);
	expect(JSON.parse(JSON.stringify(a.planner.data.tasks))).toEqual(
		JSON.parse(JSON.stringify(b.planner.data.tasks))
	);
	expect(a.planner.data.tasks[0].doneOn).toBe(a.planner.today);
	expect(b.planner.tagHue('Garden')).toBe('teal');
	expect(a.sync.message).toBe('');
	expect(a.planner.sync.unsent).toEqual({});
});

test('habit days ticked on two offline devices are all kept', async () => {
	const { a, b } = await two();
	a.do(() => a.planner.addHabit({ name: 'Run', icon: 'leaf', hue: 'green', days: [0, 1, 2, 3, 4, 5, 6] }));
	await a.run();
	await b.run();
	a.do(() => a.planner.toggleHabit(a.planner.data.habits[0], '2026-12-01'));
	b.do(() => b.planner.toggleHabit(b.planner.data.habits[0], '2026-12-02'));
	b.do(() => b.planner.editHabit(b.planner.data.habits[0], { name: 'Walk', icon: 'leaf', hue: 'green', days: [1] }));
	await a.run();
	await b.run();
	await a.run();
	for (const d of [a, b]) {
		expect(d.planner.data.habits[0].name).toBe('Walk');
		expect([...d.planner.data.habits[0].done].sort()).toEqual(['2026-12-01', '2026-12-02']);
	}
});

test('deleting travels, and so does Undo', async () => {
	const { a, b } = await two();
	add(a, 'Keep');
	add(a, 'Delete');
	await a.run();
	await b.run();
	a.do(() => a.planner.deleteTasks([a.planner.data.tasks[1]]));
	await a.run();
	await b.run();
	expect(b.tasks()).toEqual(['Keep']);
	a.do(() => a.planner.toast!.undo!());
	await a.run();
	await b.run();
	expect(b.tasks()).toEqual(['Keep', 'Delete']);
});

test('Undo leaves alone what arrived in the meantime', async () => {
	const { a, b } = await two();
	add(a, 'Mine');
	add(b, 'From the phone');
	await b.run();
	await a.run();
	a.do(() => a.planner.toast!.undo!());
	await a.run();
	await b.run();
	expect(a.tasks()).toEqual(['From the phone']);
	expect(b.tasks()).toEqual(['From the phone']);
});

test('typing while a sync is under way loses nothing', async () => {
	const { a, b } = await two();
	const id = a.do(() => a.planner.addNote('Hello'));
	await a.run();
	await b.run();
	b.do(() => (b.planner.data.notes[0].text = 'Hello from b'));
	await b.run();
	const mine = a.planner.data.notes.find((n) => n.id === id)!;
	a.do(() => (mine.text = 'Hello w'));
	meanwhile = () => {
		meanwhile = () => {};
		a.do(() => (mine.text = 'Hello world'));
	};
	await a.run();
	expect(mine.text).toBe('Hello world');
	expect(a.planner.data.notes[0]).toBe(mine);
	await a.run();
	await b.run();
	expect(b.planner.data.notes[0].text).toBe('Hello world');
});

test('on a slow connection, the second edit still beats the first', async () => {
	const { a, b } = await two();
	const id = a.do(() => a.planner.addNote('First'));
	const mine = () => a.planner.data.notes.find((n) => n.id === id)!;
	delay = 1500;
	meanwhile = () => {
		meanwhile = () => {};
		a.do(() => (mine().text = 'Second'));
	};
	await a.run();
	delay = 0;
	await a.run();
	expect(mine().text).toBe('Second');
	await b.run();
	expect(b.planner.data.notes[0].text).toBe('Second');
});

test('saving a form after the item was deleted elsewhere brings it back', async () => {
	const { a, b } = await two();
	add(a, 'Open in a form');
	await a.run();
	await b.run();
	const opened = a.planner.data.tasks[0];
	b.do(() => b.planner.deleteTasks([b.planner.data.tasks[0]]));
	await b.run();
	await a.run();
	expect(a.tasks()).toEqual([]);
	a.do(() => a.planner.editTask(opened, { text: 'Saved', tag: 'Work' }));
	await a.run();
	await b.run();
	expect(b.tasks()).toEqual(['Saved']);
});

test('a tag comes back when another device still uses it', async () => {
	const { a, b } = await two();
	add(a, 'Dig', 'Garden');
	await a.run();
	await b.run();
	add(b, 'Plant', 'Garden');
	a.do(() => a.planner.deleteTasks([a.planner.data.tasks[0]]));
	await b.run();
	await a.run();
	await b.run();
	for (const d of [a, b]) {
		expect(d.tasks()).toEqual(['Plant']);
		expect(d.planner.data.tags.map((t) => t.name)).toContain('Garden');
	}
});

test('offline changes survive closing the tab', async () => {
	const { a, b } = await two();
	online = false;
	add(a, 'On the train');
	await a.run();
	expect(a.sync.status).not.toBe('ok');
	expect(a.sync.message).not.toBe('');
	const again = await open(a.store);
	expect(again.tasks()).toEqual(['On the train']);
	online = true;
	await again.run();
	await b.run();
	expect(b.tasks()).toEqual(['On the train']);
});

test('something too long stays here and does not stop the rest', async () => {
	const { a, b } = await two();
	a.do(() => a.planner.addNote('x'.repeat(120_000)));
	add(a, 'Short');
	await a.run();
	await b.run();
	expect(b.tasks()).toEqual(['Short']);
	expect(b.planner.data.notes).toEqual([]);
	expect(a.planner.data.notes).toHaveLength(1);
	expect(a.sync.message).toMatch(/too long/);
	a.do(() => a.planner.deleteNote(a.planner.data.notes[0].id));
	await a.run();
	expect(a.sync.message).toBe('');
});

test('what was in the browser can be added, without the demo', async () => {
	const user = await person();
	const a = await open();
	add(a, 'Mine', 'Garden');
	a.do(() => a.planner.toggleTask(a.planner.data.tasks[0]));
	await a.signIn(user);
	expect(a.planner.account?.ask).toBe(true);
	expect(a.tasks()).toEqual([]);
	a.do(() => a.planner.addBrowserItems('add'));
	await a.run();
	const b = await open();
	await b.signIn(user);
	expect(b.tasks()).toEqual(['Mine']);
	expect(b.planner.tagHue('Garden')).toBe('teal');
	expect(b.planner.account?.ask).toBe(false);
	a.do(() => a.planner.signOut());
	expect(a.tasks()).toHaveLength(16);
});

test('what was in the browser can be added with the demo, or left out', async () => {
	const user = await person();
	const a = await open();
	add(a, 'Mine');
	await a.signIn(user);
	a.do(() => a.planner.addBrowserItems('leave'));
	expect(a.planner.account?.ask).toBe(false);
	expect(a.tasks()).toEqual([]);
	a.do(() => a.planner.signOut());
	expect(a.tasks()).toContain('Mine');
	await a.signIn(user);
	a.do(() => a.planner.addBrowserItems('add-with-demo'));
	await a.run();
	const b = await open();
	await b.signIn(user);
	expect(b.tasks()).toHaveLength(17);
	expect(b.planner.data.habits[0].done.length).toBeGreaterThan(50);
	expect(b.planner.data.events).toHaveLength(90);
});

test('signing out takes the account out of the browser', async () => {
	const { a } = await two();
	add(a, 'Secret');
	await a.run();
	a.do(() => a.planner.signOut());
	expect(a.store.keys().filter((key) => key !== 'life-planner:v1')).toEqual([]);
	expect(a.tasks()).not.toContain('Secret');
});

test('two people on one browser never mix', async () => {
	const [ann, bob] = [await person(), await person()];
	const a = await open();
	await a.signIn(ann);
	add(a, 'Ann’s');
	await a.run();
	await a.signIn(bob, 'Bob');
	expect(a.tasks()).toEqual([]);
	add(a, 'Bob’s');
	await a.run();
	const b = await open();
	await b.signIn(ann);
	expect(b.tasks()).toEqual(['Ann’s']);
});

test('ids keep the order things were added in, also within a millisecond', async () => {
	const a = await open();
	const ids = Array.from({ length: 500 }, () => a.newId());
	expect(ids.toSorted()).toEqual(ids);
});
