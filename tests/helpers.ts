import { Pool } from 'pg';

export const pool = new Pool({ connectionString: process.env.PLANNER_DATABASE_URL });

/** A person with nothing in their planner yet */
export async function person(name = 'Test Person') {
	const id = crypto.randomUUID();
	await pool.query(
		`insert into "user" (id, name, email, "emailVerified") values ($1, $2, $3, true)`,
		[id, name, `${id}@example.com`]
	);
	return id;
}
