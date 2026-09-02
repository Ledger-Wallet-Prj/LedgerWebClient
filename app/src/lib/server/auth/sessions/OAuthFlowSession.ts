import type { Cookies } from '@sveltejs/kit';
import crypto from 'node:crypto';

// Data stored for an in-progress OAuth authentication transaction.
interface OAuthSession {
	codeVerifier: string;
	state: string;
	nonce: string;
	createdAt: number;
}

//todo: replace with redis
const oauthSessions = new Map<string, OAuthSession>();

const OAUTH_COOKIE = 'oauth_session';
const OAUTH_SESSION_TTL_MS = 10 * 60 * 1000; // A login flow must be completed within 10 minutes.

export function createSession(cookies: Cookies, sessionData: Omit<OAuthSession, 'createdAt'>) {
	const sessionId = crypto.randomBytes(32).toString('base64url');
	const oauthSession: OAuthSession = { ...sessionData, createdAt: Date.now() };

	oauthSessions.set(sessionId, oauthSession);

	cookies.set(OAUTH_COOKIE, sessionId, {
		path: '/',
		httpOnly: true,
		secure: true,
		sameSite: 'lax',
		maxAge: OAUTH_SESSION_TTL_MS / 1000
	});
}

export function getOAuthSession(cookies: Cookies): OAuthSession | null {
	const sessionId = cookies.get(OAUTH_COOKIE);

	if (!sessionId) return null;

	const oauthSession = oauthSessions.get(sessionId);

	if (!oauthSession) {
		deleteOAuthSession(cookies);
		return null;
	}

	// delete expired sessions
	const sessionAgeMs = Date.now() - oauthSession.createdAt;
	if (sessionAgeMs >= OAUTH_SESSION_TTL_MS) {
		deleteOAuthSession(cookies);
		return null;
	}

	return oauthSession;
}

export function deleteOAuthSession(cookies: Cookies): void {
	const sessionId = cookies.get(OAUTH_COOKIE);

	if (sessionId) oauthSessions.delete(sessionId);

	cookies.delete(OAUTH_COOKIE, { path: '/' });
}


/** 
 * Removes all expired OAuth sessions from the in-memory store. 
 * This prevents abandoned sessions from accumulating indefinitely when 
 * users start authentication flows but never return to the application. 
 */ 
export function cleanupExpiredOAuthSessions(): void {
	const currentTime = Date.now();

	for (const [sessionId, oauthSession] of oauthSessions) {
		const sessionAgeMs = currentTime - oauthSession.createdAt;
		if (sessionAgeMs >= OAUTH_SESSION_TTL_MS) oauthSessions.delete(sessionId);
	}
}
