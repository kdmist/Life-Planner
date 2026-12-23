import { error, json, type RequestHandler } from '@sveltejs/kit';
import * as v from 'valibot';
import { auth } from '#lib/server/auth.ts';
import { pool } from '#lib/server/db.ts';
import { requestSchema, syncPlanner } from '#lib/server/sync.ts';
import { bytes, limits } from '#lib/sync-types.ts';

export const POST: RequestHandler = async ({ request }) => {
	if (!auth) error(404, 'Accounts are not set up');
	const session = await auth.api.getSession({ headers: request.headers });
	if (!session) error(401, 'Not signed in');

	// Another website can post a form with the person's cookies, but not JSON.
	if (!request.headers.get('content-type')?.startsWith('application/json')) {
		error(400, 'Expected JSON');
	}
	const body = await request.text();
	if (bytes(body) > limits.request) error(413, 'Too much at once');

	const parsed = v.safeParse(requestSchema, parse(body));
	if (!parsed.success) error(400, 'Not a valid request');
	// This browser holds the planner of someone else than who is signed in now.
	if (parsed.output.user !== session.user.id) error(401, 'Signed in to another account');

	try {
		return json(await syncPlanner(pool, session.user.id, parsed.output));
	} catch (e) {
		// Never the whole error: it can contain what the person wrote.
		const { name, code } = e as Error & { code?: string };
		console.error(`Sync failed: ${name} ${code ?? ''}, ${parsed.output.changes.length} changes`);
		error(500, 'Could not sync');
	}
};

function parse(body: string): unknown {
	try {
		return JSON.parse(body);
	} catch {
		return undefined;
	}
}
