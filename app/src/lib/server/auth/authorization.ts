import { redirect, type Cookies } from '@sveltejs/kit';
import { env } from '$env/dynamic/private';

import { generateOAuthParams } from '$lib/server/auth/pkce-generation';
import { createOAuthTransactionSession } from '$lib/server/auth/sessions/oauth-transaction-session';


type AuthorizationPrompt = 'login' | 'create' | 'none' | 'select_account';

/**
 * Starts the OAuth 2.0 authorization flow.
 *
 * Generates the PKCE parameters, OAuth state, and nonce, then stores the
 * sensitive transaction data server-side before redirecting the user to Authorization Server.
 *
 * @param cookies - SvelteKit's cookie interface used to persist the OAuth transaction session.
 * @throws {Redirect} Always throws a SvelteKit redirect to authorization endpoint.
 */
export async function startAuthorizationRedirect({
	cookies,
	prompt,
	returnTo
}: {
	cookies: Cookies;
	prompt?: AuthorizationPrompt;
	returnTo?: string;
}): Promise<never> {
	const { codeVerifier, codeChallenge, state, nonce } = generateOAuthParams();

	// Store OAuth transaction data server-side.
	//! Do NOT put the code_verifier in the authorization URL.
	await createOAuthTransactionSession(cookies, { codeVerifier, state, nonce, returnTo });

	const authParams = new URLSearchParams({
		response_type: 'code',
		client_id: env.CLIENT_ID,
		redirect_uri: env.REDIRECT_URI,

		scope: 'openid profile email',

		state,
		nonce,

		code_challenge: codeChallenge,
		code_challenge_method: 'S256'
	});

	if (prompt) authParams.set('prompt', prompt);

	throw redirect(
		302,
		`${env.AUTH_SERVER_URL}/realms/${env.KEYCLOAK_REALM}/protocol/openid-connect/auth?${authParams.toString()}`
	);
}
