import type { Handle } from '@sveltejs/kit';

import { getAuthenticatedSession } from '$lib/server/auth/sessions/authenticatedSession';
import { startAuthorizationRedirect } from '$lib/server/auth/authorization';

export const handle: Handle = async ({ event, resolve }) => {
	// Load the authenticated session from the server-side session store.
	// Also refreshes the access token transparently when it is about to expire.
	const session = await getAuthenticatedSession(event.cookies);

	event.locals.session = session;

	console.log("hooks session", session);

	// Protect all routes under /account.
	if (event.url.pathname.startsWith('/account') && !session) {
		// If there is no authenticated application session, start a completely new OAuth authorization flow.
		// redirect to authorization server.
		return startAuthorizationRedirect({
			cookies: event.cookies,
			returnTo: event.url.pathname + event.url.search
		});
	}

	return resolve(event);
};
