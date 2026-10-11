// auth/signup

import type { RequestHandler } from './$types';
import { startAuthorizationRedirect } from '$lib/server/auth/authorization';

export const GET: RequestHandler = async ({ cookies }) => {
	return await startAuthorizationRedirect({
		cookies,
		prompt: 'create'
	});
};
