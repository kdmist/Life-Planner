import { betterAuth } from 'better-auth';
import {
	PLANNER_BETTER_AUTH_SECRET,
	PLANNER_BETTER_AUTH_URL,
	PLANNER_DATABASE_URL,
	PLANNER_GOOGLE_CLIENT_SECRET
} from '$app/env/private';
import { PLANNER_GOOGLE_CLIENT_ID } from '$app/env/public';
import { authOptions } from './auth-options.ts';
import { pool } from './db.ts';

function create(clientId: string) {
	const needed = { PLANNER_DATABASE_URL, PLANNER_BETTER_AUTH_SECRET, PLANNER_BETTER_AUTH_URL, PLANNER_GOOGLE_CLIENT_SECRET };
	const missing = Object.entries(needed).filter(([, value]) => !value);
	if (missing.length) {
		throw new Error(`PLANNER_GOOGLE_CLIENT_ID is set, but not ${missing.map(([name]) => name).join(', ')}`);
	}
	return betterAuth({
		...authOptions,
		database: pool,
		secret: PLANNER_BETTER_AUTH_SECRET,
		baseURL: PLANNER_BETTER_AUTH_URL,
		socialProviders: {
			google: { clientId, clientSecret: PLANNER_GOOGLE_CLIENT_SECRET!, prompt: 'select_account' }
		}
	});
}

/** Null when accounts are not set up, as on Vercel's preview links. */
export const auth = PLANNER_GOOGLE_CLIENT_ID ? create(PLANNER_GOOGLE_CLIENT_ID) : null;
