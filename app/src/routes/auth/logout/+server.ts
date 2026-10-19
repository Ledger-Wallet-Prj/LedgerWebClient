import type { RequestHandler } from './$types';
import { error, redirect } from '@sveltejs/kit';
import { env } from '$env/dynamic/private';

import { endAuthenticatedSession } from '$lib/server/auth/sessions/authenticatedSession';
import { deleteOAuthTransactionSession } from '$lib/server/auth/sessions/oauth-transaction-session';

// POST only: a GET logout link could be triggered by any third-party page.
export const POST: RequestHandler = async ({ cookies, url }) => {
	const { idToken } = await endAuthenticatedSession(cookies);
	await deleteOAuthTransactionSession(cookies);

    const postLogoutRedirectUri = env.POST_LOGOUT_REDIRECT_URI ?? `${url.origin}/`;

    if (!env.CLIENT_ID) throw error(500, 'CLIENT_ID is not configured');

	const params = new URLSearchParams({
		client_id: env.CLIENT_ID,
		post_logout_redirect_uri: postLogoutRedirectUri
	});

	if (idToken) params.set('id_token_hint', idToken);

	// Ends the Keycloak SSO session and its cookies, then returns to the app.
	throw redirect(
		303,
		`${env.AUTH_SERVER_URL}/realms/${env.KEYCLOAK_REALM}/protocol/openid-connect/logout?${params}`
	);
};