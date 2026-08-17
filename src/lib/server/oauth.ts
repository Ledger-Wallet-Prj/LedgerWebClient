import { redirect, type Cookies } from '@sveltejs/kit';
import { env } from '$env/dynamic/private';
import { generateState, generateCodeVerifier, generateCodeChallenge } from './pkce';

const OAUTH_SESSION_COOKIE = 'oauth_session';

interface StartAuthOptions {
	cookies: Cookies;
	prompt?: 'login' | 'create' | 'consent' | 'select_account';
}

export function startAuthorizationRedirect({ cookies, prompt }: StartAuthOptions): never {
	const state = generateState();
	const codeVerifier = generateCodeVerifier();
	const codeChallenge = generateCodeChallenge(codeVerifier);

    console.log("oauth state", state);
    console.log(codeVerifier);
    console.log(codeChallenge);

	cookies.set(OAUTH_SESSION_COOKIE, JSON.stringify({ state, codeVerifier }), {
		path: '/',
		httpOnly: true,
		secure: true,
		sameSite: 'lax', // must survive the cross-site top-level GET back from the auth server
		maxAge: 60 * 10
	});

	const params = new URLSearchParams({
		client_id: env.CLIENT_ID,
		response_type: 'code',
		redirect_uri: env.REDIRECT_URI,
		scope: 'openid profile email shop_api',
		state,
		code_challenge: codeChallenge,
		code_challenge_method: 'S256'
	});

	if (prompt) params.set('prompt', prompt);

    console.log(params)

	// throw redirect(302, `${env.AUTH_SERVER_URL}/connect/authorize?${params.toString()}`);
    throw redirect(302, "/");
}

export { OAUTH_SESSION_COOKIE };