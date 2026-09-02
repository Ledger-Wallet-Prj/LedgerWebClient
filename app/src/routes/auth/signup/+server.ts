// auth/signup

import type { RequestHandler } from './$types';
import { startAuthorizationRedirect } from '$lib/server/auth/authorization';

export const GET: RequestHandler = ({ cookies }) => {
	return startAuthorizationRedirect({ cookies, prompt: 'create' });
};