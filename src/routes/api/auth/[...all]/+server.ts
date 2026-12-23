import { error, type RequestHandler } from '@sveltejs/kit';
import { auth } from '#lib/server/auth.ts';

const handle: RequestHandler = ({ request }) => {
	if (!auth) error(404, 'Accounts are not set up');
	return auth.handler(request);
};

export { handle as GET, handle as POST };
