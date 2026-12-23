import { defineEnvVars } from '@sveltejs/kit/env';

const optional = (value?: string) => value || undefined;

/** All optional: without them the planner works, but without accounts. See .env.example. */
export const variables = defineEnvVars({
	// Not a secret: Google shows it in the address of its sign-in page.
	PLANNER_GOOGLE_CLIENT_ID: {
		public: true,
		static: true,
		schema: optional,
		description: 'Turns accounts on. Read when the site is built.'
	},
	PLANNER_GOOGLE_CLIENT_SECRET: { schema: optional },
	PLANNER_DATABASE_URL: { schema: optional },
	PLANNER_BETTER_AUTH_SECRET: { schema: optional },
	PLANNER_BETTER_AUTH_URL: { schema: optional }
});
