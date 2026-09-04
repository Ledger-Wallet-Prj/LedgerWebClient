import type { Cookies } from '@sveltejs/kit';
import crypto from 'node:crypto';

import Redis from 'ioredis';
import { env } from '$env/dynamic/private';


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

	await redis.setex(
		redisKey(sessionId),
		sessionData.expiresIn,
		JSON.stringify(authenticatedSession)
	);

	cookies.set(SESSION_COOKIE, sessionId, {
		path: '/',
		httpOnly: true,
		secure: true,
		sameSite: 'lax',
		maxAge: sessionData.expiresIn // Keep the browser cookie aligned with the access-token lifetime
	});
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

	if (Date.now() >= authenticatedSession.expiresAt) {
		deleteAuthenticatedSession(cookies);
		return null;
	}

	return authenticatedSession;
}

export async function deleteAuthenticatedSession(cookies: Cookies): Promise<void> {
	const sessionId = cookies.get(SESSION_COOKIE);
	if (sessionId) await redis.del(redisKey(sessionId));
	cookies.delete(SESSION_COOKIE, { path: '/' });
}
