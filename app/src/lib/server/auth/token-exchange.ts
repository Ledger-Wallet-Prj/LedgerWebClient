import { env } from '$env/dynamic/private';

/**
 * Represents the token response returned by Authorization Server after a successful
 * OAuth 2.0 authorization-code exchange.
 */
export interface TokenResponse {
	access_token: string;
	token_type: string;
	expires_in: number;

	refresh_token?: string;
	refresh_expires_in?: number;

	id_token: string;

	scope?: string;
	session_state?: string;
}

/**
 * Exchanges an OAuth 2.0 authorization code for tokens using Authorization Servers's token endpoint.
 *
 * PKCE is enforced by sending the original code verifier that was generated before the authorization request.
 *
 * @param authorizationCode - The authorization code returned by Authorization Server.
 * @param pkceCodeVerifier - The PKCE code verifier associated with the request.
 * @returns The access token and ID token returned by Keycloak.
 *
 * @throws {Error} If the token exchange fails or Authorization Server returns an incomplete token response.
 */
export async function exchangeAuthorizationCode({
	authorizationCode,
	pkceCodeVerifier
}: {
	authorizationCode: string;
	pkceCodeVerifier: string;
}): Promise<TokenResponse> {
	const keycloakTokenEndpoint = `${env.AUTH_SERVER_URL}/realms/${env.KEYCLOAK_REALM}/protocol/openid-connect/token`;

	const tokenRequestBody = new URLSearchParams({
		grant_type: 'authorization_code',

		client_id: env.CLIENT_ID,
		client_secret: env.CLIENT_SECRET,
		redirect_uri: env.REDIRECT_URI,

		code: authorizationCode,
		code_verifier: pkceCodeVerifier
	});

	const tokenResponse = await fetch(keycloakTokenEndpoint, {
		method: 'POST',
		headers: {
			'Content-Type': 'application/x-www-form-urlencoded'
		},
		body: tokenRequestBody
	});

	if (!tokenResponse.ok) {
		throw new Error('Keycloak authorization-code exchange failed');
	}

	const tokenResponseData = (await tokenResponse.json()) as TokenResponse;

	if (!tokenResponseData.access_token || !tokenResponseData.id_token)
		throw new Error('Keycloak returned an incomplete token response');

	return tokenResponseData;
}
