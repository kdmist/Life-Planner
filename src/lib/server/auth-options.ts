import type { BetterAuthOptions } from 'better-auth';

const DAY = 60 * 60 * 24;

/** Shared with the tests and with the script that writes the first migration. */
export const authOptions = {
	appName: 'Life Planner',
	session: { expiresIn: 30 * DAY, updateAge: DAY },
	account: { encryptOAuthTokens: true },
	user: { deleteUser: { enabled: true } },
	telemetry: { enabled: false }
} satisfies BetterAuthOptions;
