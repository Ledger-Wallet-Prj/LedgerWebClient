import type { RequestHandler } from './$types';
import { startAuthorizationRedirect } from '$lib/server/oauth';

export const GET: RequestHandler = ({ cookies }) => {
	return startAuthorizationRedirect({ cookies, prompt: 'create' });
};