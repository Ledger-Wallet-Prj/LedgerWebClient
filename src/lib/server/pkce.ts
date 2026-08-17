import { randomBytes, createHash } from 'node:crypto';

const base64url = (input: Buffer): string => 
	input.toString('base64')
		.replace(/\+/g, '-')
		.replace(/\//g, '_')
		.replace(/=+$/, '');

export const generateState = (): string => 
	base64url(randomBytes(32));

export const generateCodeVerifier = (): string =>
	base64url(randomBytes(32)); // 43 chars, within RFC 7636's 43-128 range

export function generateCodeChallenge(codeVerifier: string): string {
	const digest = createHash('sha256').update(codeVerifier).digest();
	return base64url(digest); // S256 challenge
}