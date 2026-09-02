import type { Cookies } from '@sveltejs/kit';
import crypto from 'node:crypto';

// Represents an authenticated user's server-side session.
export interface AuthenticatedSession {
	sub: string;
	email?: string;
	name?: string;

	accessToken: string;
	refreshToken?: string;

	expiresAt: number;
	createdAt: number;
}

export interface CreateAuthenticatedSessionData {
	sub: string;
	email?: string;
	name?: string;
	accessToken: string;
	refreshToken?: string;
	expiresIn: number;
}

//todo: Replace these Maps with Redis/database storage in production
const authenticatedSessions = new Map<string, AuthenticatedSession>();

const SESSION_COOKIE = 'authenticated_session';

export function createAuthenticatedSession(
	cookies: Cookies,
	sessionData: CreateAuthenticatedSessionData
) {
	const sessionId = crypto.randomBytes(32).toString('base64url');

	authenticatedSessions.set(sessionId, {
		sub: sessionData.sub,
		email: sessionData.email,
		name: sessionData.name,

		accessToken: sessionData.accessToken,
		refreshToken: sessionData.refreshToken,

		expiresAt: Date.now() + sessionData.expiresIn * 1000,
		createdAt: Date.now()
	});

	cookies.set(SESSION_COOKIE, sessionId, {
		path: '/',
		httpOnly: true,
		secure: true,
		sameSite: 'lax',
		maxAge: sessionData.expiresIn // Keep the browser cookie aligned with the access-token lifetime
	});
}

export function getAuthenticatedSession(cookies: Cookies): AuthenticatedSession | null {
	const sessionId = cookies.get(SESSION_COOKIE);

	if (!sessionId) return null;

	const authenticatedSession = authenticatedSessions.get(sessionId);

	if (!authenticatedSession) {
		deleteAuthenticatedSession(cookies);
		return null;
	}

	if (Date.now() >= authenticatedSession.expiresAt) {
		deleteAuthenticatedSession(cookies);
		return null;
	}

	return authenticatedSession;
}

export function deleteAuthenticatedSession(cookies: Cookies): void {
	const sessionId = cookies.get(SESSION_COOKIE);

	if (sessionId) authenticatedSessions.delete(sessionId);

	cookies.delete(SESSION_COOKIE, { path: '/' });
}

export function cleanupExpiredAuthenticatedSessions(): void {
	const currentTime = Date.now();

	for (const [sessionId, authenticatedSession] of authenticatedSessions) {
		if (currentTime >= authenticatedSession.expiresAt) authenticatedSessions.delete(sessionId);
	}
}
