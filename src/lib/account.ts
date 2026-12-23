import { createAuthClient } from 'better-auth/client';
import { planner } from '#lib/store.svelte.ts';
import { sync } from '#lib/sync.svelte.ts';

// Loaded only when someone signs in, signs out or opens the settings of their account.
const client = createAuthClient();

const unreachable = 'Couldn’t reach the server. Check your connection and try again.';

/** Goes to Google. Afterwards the browser comes back to Settings, with `after` in the address. */
export async function signIn(after: 'signed-in' | 'delete' = 'signed-in') {
	const { error } = await client.signIn
		.social({
			provider: 'google',
			callbackURL: `/settings?${after}`,
			errorCallbackURL: '/settings?failed'
		})
		.catch(() => ({ error: true }));
	return error ? unreachable : '';
}

/** Back from Google: opens the planner of whoever signed in. */
export async function finishSignIn() {
	const { data } = await client.getSession().catch(() => ({ data: null }));
	if (!data) return 'Signing in didn’t work. Please try again.';
	planner.signIn(data.user);
	await sync.run();
	return '';
}

/** Returns how many changes would be lost, or what went wrong. */
export async function signOut(force = false): Promise<{ unsent?: number; error?: string }> {
	await sync.run();
	const unsent = Object.keys(planner.sync.unsent).length;
	if (unsent && !force) return { unsent };
	const { error } = await client.signOut().catch(() => ({ error: true }));
	if (error) return { error: unreachable };
	planner.signOut();
	return {};
}

/** Deletes the account and everything in it. `again` means the person has to sign in first. */
export async function deleteAccount(): Promise<{ again?: boolean; error?: string }> {
	const { error } = await client
		.deleteUser()
		.catch(() => ({ error: { code: '', status: 0 } }));
	if (error) {
		const again = error.code === 'SESSION_EXPIRED' || error.status === 401;
		return again ? { again } : { error: unreachable };
	}
	planner.signOut();
	return {};
}
