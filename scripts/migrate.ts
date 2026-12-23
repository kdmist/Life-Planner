// Runs the files in migrations/ that this database has not had yet, in order.
// pnpm migrate            uses .env
// pnpm migrate .env.live  uses another file, such as one for Neon
import { readdir, readFile } from 'node:fs/promises';
import { setDefaultAutoSelectFamilyAttemptTimeout } from 'node:net';
import { join } from 'node:path';
import { Client } from 'pg';

// Node gives up on an address after 250 ms, too short for a database far away.
setDefaultAutoSelectFamilyAttemptTimeout(3000);

export async function migrate(connectionString: string) {
	const folder = join(import.meta.dirname, '../migrations');
	const files = (await readdir(folder)).filter((file) => file.endsWith('.sql')).sort();
	const db = new Client({ connectionString });
	await db.connect();
	const done: string[] = [];
	try {
		await db.query('begin');
		// Two people running this at once take turns.
		await db.query('select pg_advisory_xact_lock(7243)');
		await db.query(
			'create table if not exists migration (name text primary key, run_at timestamptz not null default now())'
		);
		const { rows } = await db.query<{ name: string }>('select name from migration');
		for (const file of files.filter((name) => !rows.some((row) => row.name === name))) {
			await db.query(await readFile(join(folder, file), 'utf8'));
			await db.query('insert into migration (name) values ($1)', [file]);
			done.push(file);
		}
		await db.query('commit');
	} finally {
		await db.end();
	}
	return done;
}

if (import.meta.main) {
	process.loadEnvFile(process.argv[2] ?? '.env');
	const url = process.env.PLANNER_DATABASE_URL_UNPOOLED;
	if (!url) throw new Error('Set PLANNER_DATABASE_URL_UNPOOLED');
	console.log(`Database: ${new URL(url).host}`);
	const done = await migrate(url);
	console.log(done.length ? `Done: ${done.join(', ')}` : 'Nothing to do');
}
