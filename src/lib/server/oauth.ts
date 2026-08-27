import { redirect, type Cookies } from '@sveltejs/kit';
import { env } from '$env/dynamic/private';
import { createSession } from './session';
import { generateOAuthParams } from './pkce-generation';

export function startAuthorizationRedirect({ cookies }: { cookies: Cookies }): never {
	const { codeVerifier, codeChallenge, state, nonce } = generateOAuthParams();

	// Persist verifier/state/nonce server-side, keyed by the session cookie,
	// so the callback route can validate them once the user comes back
	createSession(cookies, { codeVerifier, state, nonce });

	const params = new URLSearchParams({
		response_type: 'code',
		client_id: env.CLIENT_ID,
		redirect_uri: env.REDIRECT_URI,
		scope: 'openid profile email ledger_resource_server',
		state,
		nonce,
		code_challenge: codeChallenge,
		code_challenge_method: 'S256'
	});

	throw redirect(302, `${env.AUTH_SERVER_URL}/connect/authorize?${params.toString()}`);
}