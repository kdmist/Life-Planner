import { Client } from 'pg';
import { migrate } from '../scripts/migrate.ts';

/** An empty database for every run. The name has to end in `_test`, so it can't hit a real one. */
export default async function setup() {
	const url = new URL(process.env.PLANNER_DATABASE_URL!);
	const name = url.pathname.slice(1);
	if (!/^\w+_test$/.test(name)) throw new Error(`${name} is not a test database`);
	const server = new URL(url);
	server.pathname = '/postgres';
	const db = new Client({ connectionString: server.href });
	await db.connect();
	await db.query(`drop database if exists ${name} with (force)`);
	await db.query(`create database ${name}`);
	await db.end();
	await migrate(url.href);
}
