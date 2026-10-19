import type { Cookies } from '@sveltejs/kit';
import crypto from 'node:crypto';

import Redis from 'ioredis';
import { env } from '$env/dynamic/private';
import { refreshAccessToken } from '../token-exchange';


// Represents an authenticated user's server-side session.
export interface AuthenticatedSession {
	sub: string;
	email?: string;
	name?: string;

	accessToken: string;
	refreshToken?: string;
	idToken?: string;

	/** When the ACCESS token expires (ms since epoch). */
	expiresAt: number;
	createdAt: number;
}

export interface CreateAuthenticatedSessionData {
	sub: string;
	email?: string;
	name?: string;
	
	accessToken: string;
	refreshToken?: string;
	idToken?: string;
	
	expiresIn: number;
	refreshExpiresIn?: number;
}

const redis = new Redis({
	host: env.REDIS_HOST,
	port: Number(env.REDIS_PORT),
	password: env.REDIS_PASSWORD
});


//todo: Replace these Maps with Redis/database storage in production
// const authenticatedSessions = new Map<string, AuthenticatedSession>();

const SESSION_COOKIE = 'authenticated_session';
const REDIS_KEY_PREFIX = 'auth_session:';

const redisKey = (sessionId: string): string => `${REDIS_KEY_PREFIX}${sessionId}`;

// Refresh slightly before the access token actually expires.
const REFRESH_SKEW_MS = 30_000;


/**
 * The app session must live as long as the refresh token, not the access token,
 * otherwise there is nothing left to refresh with.
 */
function sessionTtlSeconds(expiresIn: number, refreshExpiresIn?: number, hasRefreshToken?: boolean): number {
	if (hasRefreshToken && refreshExpiresIn && refreshExpiresIn > 0) return refreshExpiresIn;
	return expiresIn;
}


async function persistSession(cookies: Cookies, sessionId: string, session: AuthenticatedSession, ttlSeconds: number): Promise<void> {
	await redis.setex(redisKey(sessionId), ttlSeconds, JSON.stringify(session));

	cookies.set(SESSION_COOKIE, sessionId, {
		path: '/',
		httpOnly: true,
		secure: true,
		sameSite: 'lax',
		maxAge: ttlSeconds
	});
}

export async function createAuthenticatedSession(
	cookies: Cookies,
	sessionData: CreateAuthenticatedSessionData
): Promise<void> {
	const sessionId = crypto.randomBytes(32).toString('base64url');

	const authenticatedSession: AuthenticatedSession = {
		sub: sessionData.sub,
		email: sessionData.email,
		name: sessionData.name,

		accessToken: sessionData.accessToken,
		refreshToken: sessionData.refreshToken,

		expiresAt: Date.now() + sessionData.expiresIn * 1000,
		createdAt: Date.now()
	};

	// await redis.setex(
	// 	redisKey(sessionId),
	// 	sessionData.expiresIn,
	// 	JSON.stringify(authenticatedSession)
	// );

	// cookies.set(SESSION_COOKIE, sessionId, {
	// 	path: '/',
	// 	httpOnly: true,
	// 	secure: true,
	// 	sameSite: 'lax',
	// 	maxAge: sessionData.expiresIn // Keep the browser cookie aligned with the access-token lifetime
	// });

	const ttl = sessionTtlSeconds(sessionData.expiresIn, sessionData.refreshExpiresIn, !!sessionData.refreshToken);
	await persistSession(cookies, sessionId, authenticatedSession, ttl);
}

export async function getAuthenticatedSession(cookies: Cookies): Promise<AuthenticatedSession | null> {
	const sessionId = cookies.get(SESSION_COOKIE);
	if (!sessionId) return null;

	const serializedSession = await redis.get(redisKey(sessionId));
	if (!serializedSession) {
		// Key missing or already expired in Redis; clear the stale cookie.
		await deleteAuthenticatedSession(cookies);
		return null;
	}

	let authenticatedSession: AuthenticatedSession;
	try {
		authenticatedSession = JSON.parse(serializedSession) as AuthenticatedSession;
	} catch {
		// Corrupt/unparseable value shouldn't be trusted; treat like a missing session.
		await deleteAuthenticatedSession(cookies);
		return null;
	}

	// Access token still fresh: nothing to do.
	if (Date.now() < authenticatedSession.expiresAt - REFRESH_SKEW_MS) return authenticatedSession;
	
	// Access token expired or about to: try to refresh.
	if (!authenticatedSession.refreshToken) {
		await deleteAuthenticatedSession(cookies);
		return null;
	}

	const tokens = await refreshAccessToken(authenticatedSession.refreshToken);
	if (!tokens) {
		// Refresh token expired/revoked or the Keycloak SSO session ended: sign in again.
		await deleteAuthenticatedSession(cookies);
		return null;
	}

	const refreshed: AuthenticatedSession = {
		...authenticatedSession,
		accessToken: tokens.access_token,
		refreshToken: tokens.refresh_token ?? authenticatedSession.refreshToken,
		idToken: tokens.id_token ?? authenticatedSession.idToken,
		expiresAt: Date.now() + tokens.expires_in * 1000
	};

	const ttl = sessionTtlSeconds(tokens.expires_in, tokens.refresh_expires_in, true);
	await persistSession(cookies, sessionId, refreshed, ttl);

	return refreshed;

	// if (Date.now() >= authenticatedSession.expiresAt) {
	// 	deleteAuthenticatedSession(cookies);
	// 	return null;
	// }

	// return authenticatedSession;
}

export async function deleteAuthenticatedSession(cookies: Cookies): Promise<void> {
	const sessionId = cookies.get(SESSION_COOKIE);
	if (sessionId) await redis.del(redisKey(sessionId));
	cookies.delete(SESSION_COOKIE, { path: '/' });
}


/**
 * Removes the app session (Redis key + cookie) and returns the ID token
 * so the caller can end the Keycloak SSO session too.
 * Reads the session raw, without triggering a token refresh.
 */
export async function endAuthenticatedSession(cookies: Cookies): Promise<{ idToken?: string }> {
	const sessionId = cookies.get(SESSION_COOKIE);
	let idToken: string | undefined;

	if (sessionId) {
		const serialized = await redis.get(redisKey(sessionId));
		if (serialized) {
			try {
				idToken = (JSON.parse(serialized) as AuthenticatedSession).idToken;
			} catch {
				// Corrupt value: nothing to recover, it gets deleted below.
			}
		}
	}

	await deleteAuthenticatedSession(cookies);
	return { idToken };
}