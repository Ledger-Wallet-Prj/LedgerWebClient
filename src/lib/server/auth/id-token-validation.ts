import { env } from '$env/dynamic/private';
import { createRemoteJWKSet, jwtVerify } from 'jose';

// Claims contained in a OpenID Connect ID token. 
interface IdTokenClaims {
	sub: string;

	email?: string;
	name?: string;

	nonce?: string;

	iss: string;
	aud: string | string[];

	exp: number;
	iat: number;
}

// The OpenID Connect issuer URL for the configured realm.
const issuer = `${env.AUTH_SERVER_URL}/realms/${env.KEYCLOAK_REALM}`;

// Remote JSON Web Key Set used to verify the signature of ID tokens.
const jwks = createRemoteJWKSet(new URL(`${issuer}/protocol/openid-connect/certs`));


/** 
 * Validates a OpenID Connect ID token. 
 * The validation verifies: 
 * - The JWT signature using Keycloak's remote JWKS. 
 * - The expected issuer. 
 * - The expected audience (our OAuth client). 
 * - The presence of a valid subject. 
 * - The nonce generated for the original authentication request. 
 * 
 * @param idToken - The raw ID token returned by Authorization Server. 
 * @param expectedNonce - The nonce generated for the original authorization request and stored in the server-side OAuth session. 
 *
 * @returns The validated ID token claims. 
 * 
 * @throws {Error} If the token signature or registered claims are invalid, or if the token's subject or nonce is invalid. 
 */
export async function validateIdToken({
	idToken,
	expectedNonce
}: {
	idToken: string;
	expectedNonce: string;
}): Promise<IdTokenClaims> {
	const { payload } = await jwtVerify(idToken, jwks, {
		issuer,
		audience: env.CLIENT_ID // The ID token audience must identify our client.
	});

	if (typeof payload.sub !== 'string') throw new Error('ID token does not contain a valid subject');

	if (payload.nonce !== expectedNonce) throw new Error('ID token nonce mismatch');

	return payload as unknown as IdTokenClaims;
}
