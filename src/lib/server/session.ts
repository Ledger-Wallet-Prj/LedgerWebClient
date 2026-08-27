import crypto from 'node:crypto';
import type { Cookies } from '@sveltejs/kit';

interface OAuthSessionData {
	codeVerifier: string;
	state: string;
	nonce: string;
	createdAt: number;
}

const OAUTH_SESSION_COOKIE = 'oauth_session';
const OAUTH_SESSION_TTL_MS = 10 * 60 * 1000; // login flow should complete within 10 min

// In-memory store — swap for Redis/DB if you run more than one server instance,
// since a cookie on the callback request could land on a different process.
const store = new Map<string, OAuthSessionData>();

function isExpired(data: OAuthSessionData): boolean {
	return Date.now() - data.createdAt > OAUTH_SESSION_TTL_MS;
}

function cleanupExpired(): void {
	for (const [id, data] of store) {
		if (isExpired(data)) store.delete(id);
	}
}

export function createSession(
	cookies: Cookies,
	data: Omit<OAuthSessionData, 'createdAt'>
): string {
	cleanupExpired();

	const sessionId = crypto.randomBytes(32).toString('base64url');
	store.set(sessionId, { ...data, createdAt: Date.now() });

	cookies.set(OAUTH_SESSION_COOKIE, sessionId, {
		path: '/',
		httpOnly: true,
		secure: true,
		// must be 'lax', not 'strict' — the auth server redirects back to your
		// callback as a top-level navigation, and a strict cookie won't be sent then
		sameSite: 'lax',
		maxAge: OAUTH_SESSION_TTL_MS / 1000
	});

	return sessionId;
}

export function getSession(cookies: Cookies): OAuthSessionData | null {
	const sessionId = cookies.get(OAUTH_SESSION_COOKIE);
	if (!sessionId) return null;

	const data = store.get(sessionId);
	if (!data || isExpired(data)) {
		store.delete(sessionId);
		cookies.delete(OAUTH_SESSION_COOKIE, { path: '/' });
		return null;
	}

	return data;
}

export function updateSession(cookies: Cookies, patch: Partial<OAuthSessionData>): void {
	const sessionId = cookies.get(OAUTH_SESSION_COOKIE);
	if (!sessionId) throw new Error('No active OAuth session to update');

	const existing = store.get(sessionId);
	if (!existing) throw new Error('OAuth session not found or expired');

	store.set(sessionId, { ...existing, ...patch });
}

export function deleteSession(cookies: Cookies): void {
	const sessionId = cookies.get(OAUTH_SESSION_COOKIE);
	if (sessionId) store.delete(sessionId);
	cookies.delete(OAUTH_SESSION_COOKIE, { path: '/' });
}