import type { RequestHandler } from './$types';
import { error } from '@sveltejs/kit';
import { OAUTH_SESSION_COOKIE } from '$lib/server/oauth';

export const GET: RequestHandler = ({ url, cookies }) => {
	const code = url.searchParams.get('code');
	const returnedState = url.searchParams.get('state');
	const authError = url.searchParams.get('error');

    console.log("callback code", code);

	if (authError) throw error(400, `Authorization server returned an error: ${authError}`);

	const sessionRaw = cookies.get(OAUTH_SESSION_COOKIE);
	if (!code || !returnedState || !sessionRaw) {
		throw error(400, 'Missing code/state, or the auth session cookie expired');
	}

	const { state: expectedState, codeVerifier } = JSON.parse(sessionRaw) as {
		state: string;
		codeVerifier: string;
	};

	if (returnedState !== expectedState) throw error(400, 'State mismatch — possible CSRF');

	cookies.delete(OAUTH_SESSION_COOKIE, { path: '/' });

	// TODO next: POST { grant_type: 'authorization_code', code, code_verifier: codeVerifier,
	// redirect_uri, client_id } to `${env.AUTH_SERVER_URL}/connect/token`
	return Response.json({ ok: true, receivedCode: code, hadVerifier: Boolean(codeVerifier) });
};