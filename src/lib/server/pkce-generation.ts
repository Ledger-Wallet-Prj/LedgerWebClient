import crypto from 'node:crypto';

export interface OAuthParams {
	codeVerifier: string;
	codeChallenge: string;
	state: string;
	nonce: string;
}

export function generateOAuthParams(): OAuthParams {
	// 43-128 chars, cryptographically random
	const codeVerifier = crypto.randomBytes(32).toString('base64url');
	const codeChallenge = crypto.createHash('sha256').update(codeVerifier).digest('base64url');

	const state = crypto.randomBytes(16).toString('hex'); // CSRF protection
	const nonce = crypto.randomBytes(16).toString('hex'); // OIDC replay protection

	return { codeVerifier, codeChallenge, state, nonce };
}