import type { HandleServerError } from '@sveltejs/kit/hooks';

/** SvelteKit only logs errors that have a stack trace; the ones about the setup don't always. */
export const handleError: HandleServerError = ({ kind, error }) => {
	if (kind !== 'unknown') return;
	console.error(error instanceof Error ? error.stack || `${error.name}: ${error.message}` : error);
};
