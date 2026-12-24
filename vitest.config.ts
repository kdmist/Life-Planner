import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vitest/config';

// Needs the database of compose.dev.yaml; tests/setup.ts makes a separate one in it.
Object.assign(process.env, {
	PLANNER_DATABASE_URL:
		process.env.TEST_DATABASE_URL ?? 'postgres://postgres:postgres@localhost:5433/planner_test',
	PLANNER_BETTER_AUTH_URL: 'http://localhost:5173',
	PLANNER_BETTER_AUTH_SECRET: 'only-for-tests-only-for-tests-only-for-tests',
	PLANNER_GOOGLE_CLIENT_ID: 'test',
	PLANNER_GOOGLE_CLIENT_SECRET: 'test'
});

export default defineConfig({
	// A folder of its own: otherwise a running `pnpm dev` takes over the values above.
	plugins: [sveltekit({ compilerOptions: { runes: true }, outDir: '.svelte-kit/test' })],
	test: {
		globalSetup: 'tests/setup.ts',
		testTimeout: 20_000,
		projects: [
			{
				extends: true,
				test: { name: 'server', environment: 'node', include: ['tests/server.test.ts'] }
			},
			{
				extends: true,
				resolve: { conditions: ['browser'] },
				test: {
					name: 'browser',
					environment: 'happy-dom',
					include: ['tests/items.test.ts', 'tests/money.test.ts', 'tests/devices.test.ts']
				}
			}
		]
	}
});
