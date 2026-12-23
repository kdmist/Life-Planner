import * as v from 'valibot';
import {
	bytes,
	kinds,
	limits,
	type Item,
	type RefusalReason,
	type SyncRequest,
	type SyncResponse
} from '#lib/sync-types.ts';
import type { Pool, PoolClient } from 'pg';
import { isId, schemas } from './schemas.ts';

// The only code that reads or writes planner data. Every query in here is limited to `userId`,
// which comes from the session and never from the request.

const PAGE_ITEMS = 2000;
const PAGE_BYTES = 3_000_000;
const CLOCK_MARGIN = 60_000;

const whole = v.pipe(v.number(), v.safeInteger(), v.minValue(0));

export const requestSchema = v.object({
	user: v.string(),
	now: whole,
	base: whole,
	since: whole,
	changes: v.pipe(
		v.array(
			v.object({
				kind: v.picklist(kinds),
				id: v.string(),
				data: v.nullable(v.looseObject({})),
				editedAt: whole
			})
		),
		v.maxLength(limits.changes),
		v.check((list) => new Set(list.map(key)).size === list.length, 'The same item twice')
	)
}) satisfies v.GenericSchema<unknown, SyncRequest>;

const key = ({ kind, id }: Pick<Item, 'kind' | 'id'>) => `${kind}|${id}`;

type Row = Item & { rev: string; size: number };
type Accepted = SyncRequest['changes'][number] & { json: string | null };

/** Saves what a device changed, and returns everything that is new to it. */
export async function syncPlanner(
	pool: Pool,
	userId: string,
	{ now, base, since, changes }: Omit<SyncRequest, 'user'>
): Promise<SyncResponse> {
	const { accepted, refused } = check(changes);
	const db = await pool.connect();
	try {
		await db.query('begin');
		if (accepted.length) {
			// This also locks the person's row, so devices that sync at the same time take turns.
			const { rows } = await db.query<{ rev: string }>(
				`insert into planner (user_id, rev) values ($1, $2)
				on conflict (user_id) do update set rev = planner.rev + $2
				returning rev`,
				[userId, accepted.length]
			);
			const fitting = await fit(db, userId, accepted, refused);
			await save(db, userId, fitting, now, base, Number(rows[0].rev) - accepted.length);
		}
		const page = await read(db, userId, since);

		// A change that lost to a newer one: send back what is saved, so the device corrects itself.
		const sent = new Set(page.changes.map(key));
		const refusedKeys = new Set(refused.map(key));
		const lost = accepted.filter((c) => !sent.has(key(c)) && !refusedKeys.has(key(c)));
		if (lost.length) {
			const { rows } = await db.query<Item>(
				`select kind, id, data from item
				join unnest($2::text[], $3::text[]) as lost (kind, id) using (kind, id)
				where user_id = $1`,
				[userId, lost.map((c) => c.kind), lost.map((c) => c.id)]
			);
			page.changes.push(...rows);
		}
		await db.query('commit');
		return { ...page, refused };
	} catch (error) {
		await db.query('rollback').catch(() => {});
		throw error;
	} finally {
		db.release();
	}
}

/** Takes out the changes that are not valid, without stopping the others. */
function check(changes: SyncRequest['changes']) {
	const accepted: Accepted[] = [];
	const refused: SyncResponse['refused'] = [];
	for (const change of changes) {
		const { kind, id, data } = change;
		const refuse = (reason: RefusalReason) => refused.push({ kind, id, reason });
		if (!isId(kind, id)) {
			refuse('invalid');
			continue;
		}
		if (!data) {
			accepted.push({ ...change, json: null });
			continue;
		}
		const parsed = v.safeParse(schemas[kind], data);
		if (!parsed.success) {
			refuse('invalid');
			continue;
		}
		const json = JSON.stringify(parsed.output);
		if (bytes(json) > limits.item) refuse('too-large');
		else accepted.push({ ...change, json });
	}
	return { accepted, refused };
}

/** Leaves out what an account has no room for. Deleting is always possible. */
async function fit(
	db: PoolClient,
	userId: string,
	accepted: Accepted[],
	refused: SyncResponse['refused']
) {
	const { rows } = await db.query<{ size: number }>(
		`select coalesce(sum(octet_length(data::text)), 0)::float8 as size from item where user_id = $1`,
		[userId]
	);
	let { size } = rows[0];
	return accepted.filter(({ kind, id, json }) => {
		if (!json) return true;
		size += bytes(json);
		if (size <= limits.account) return true;
		refused.push({ kind, id, reason: 'full' });
		return false;
	});
}

/**
 * Each change gets its own `rev`, counting on from `rev`. A change to the version the device
 * had already seen always wins. Otherwise two devices changed the same item, and the newest wins.
 */
async function save(
	db: PoolClient,
	userId: string,
	changes: Accepted[],
	deviceNow: number,
	base: number,
	rev: number
) {
	// Corrects for a device whose clock is wrong; nothing can be edited in the future.
	const serverNow = Date.now();
	const difference = serverNow - deviceNow;
	// A small difference is mostly the time the request took to get here.
	const shift = Math.abs(difference) > CLOCK_MARGIN ? difference : 0;
	await db.query(
		`insert into item (user_id, kind, id, data, edited_at, rev)
		select $1, kind, id, data::jsonb, to_timestamp(edited_at / 1000), $6::bigint + n
		from unnest($2::text[], $3::text[], $4::text[], $5::float8[])
			with ordinality as change (kind, id, data, edited_at, n)
		on conflict (user_id, kind, id) do update
			set data = excluded.data, edited_at = excluded.edited_at, rev = excluded.rev
			where item.rev <= $7 or excluded.edited_at > item.edited_at`,
		[
			userId,
			changes.map((c) => c.kind),
			changes.map((c) => c.id),
			changes.map((c) => c.json),
			changes.map((c) => Math.max(0, Math.min(c.editedAt + shift, serverNow))),
			rev,
			base
		]
	);
}

/** Everything after `since`, in the order it was saved, up to what fits in one answer. */
async function read(db: PoolClient, userId: string, since: number) {
	const { rows: planners } = await db.query<{ rev: string }>(
		'select rev from planner where user_id = $1',
		[userId]
	);
	const rev = Number(planners[0]?.rev ?? 0);
	// A device can only be ahead after an old copy of the database was put back: start over.
	const from = since > rev ? 0 : since;
	const { rows } = await db.query<Row>(
		`select kind, id, data, rev, coalesce(octet_length(data::text), 0) as size
		from item where user_id = $1 and rev > $2 order by rev limit $3`,
		[userId, from, PAGE_ITEMS]
	);
	let size = 0;
	const fits = rows.findIndex((row, i) => (size += row.size) > PAGE_BYTES && i > 0);
	const page = fits < 0 ? rows : rows.slice(0, fits);
	const more = page.length < rows.length || rows.length === PAGE_ITEMS;
	return {
		rev: more ? Number(page.at(-1)!.rev) : rev,
		more,
		changes: page.map(({ kind, id, data }): Item => ({ kind, id, data }))
	};
}
