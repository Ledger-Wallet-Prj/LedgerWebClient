import type { Handle } from '@sveltejs/kit';

import { getAuthenticatedSession } from '$lib/server/auth/sessions/authenticatedSession';
import { startAuthorizationRedirect } from '$lib/server/auth/authorization';

export const handle: Handle = async ({ event, resolve }) => {
	// Load the authenticated session from the server-side session store.
	const session = await getAuthenticatedSession(event.cookies);

	event.locals.session = session;

	// Protect all routes under /account.
	if (event.url.pathname.startsWith('/account') && !session) {
		// If there is no authenticated application session, start a completely new OAuth authorization flow.
		// redirect to authorization server.
		return startAuthorizationRedirect({
			cookies: event.cookies
		});
	}

	return resolve(event);
};
