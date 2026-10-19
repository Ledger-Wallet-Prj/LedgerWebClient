import type { Cookies } from '@sveltejs/kit';
import crypto from 'node:crypto';

import Redis from 'ioredis';
import { env } from '$env/dynamic/private';

// Data stored for an in-progress OAuth authentication transaction.
interface OAuthTransactionSession {
	codeVerifier: string;
	state: string;
	nonce: string;
	returnTo?: string;
	createdAt: number;
}

const redis = new Redis({
	host: env.REDIS_HOST,
	port: Number(env.REDIS_PORT),
	password: env.REDIS_PASSWORD
});

const OAUTH_COOKIE = 'oauth_session';
const OAUTH_SESSION_TTL_SECONDS = 10 * 60; // A login flow must be completed within 10 minutes.

const REDIS_KEY_PREFIX = 'oauth_session:';

const redisKey = (sessionId: string): string => `${REDIS_KEY_PREFIX}${sessionId}`;

export async function createOAuthTransactionSession(
	cookies: Cookies,
	sessionData: Omit<OAuthTransactionSession, 'createdAt'>
): Promise<void> {
	const sessionId = crypto.randomBytes(32).toString('base64url');
	const oauthSession: OAuthTransactionSession = { ...sessionData, createdAt: Date.now() };

	// SETEX handles TTL/expiry natively, so there's no need for a manual cleanup sweep.
	await redis.setex(redisKey(sessionId), OAUTH_SESSION_TTL_SECONDS, JSON.stringify(oauthSession));

	cookies.set(OAUTH_COOKIE, sessionId, {
		path: '/',
		httpOnly: true,
		secure: true,
		sameSite: 'lax',
		maxAge: OAUTH_SESSION_TTL_SECONDS
	});
}

export async function getOAuthTransactionSession(
	cookies: Cookies
): Promise<OAuthTransactionSession | null> {
	const sessionId = cookies.get(OAUTH_COOKIE);
	if (!sessionId) return null;

	const serializedSession = await redis.get(redisKey(sessionId));
	if (!serializedSession) {
		// Key missing or already expired in Redis; clear the stale cookie.
		await deleteOAuthTransactionSession(cookies);
		return null;
	}

	try {
		return JSON.parse(serializedSession) as OAuthTransactionSession;
	} catch {
		// Corrupt/unparseable value shouldn't be trusted; treat like a missing session.
		await deleteOAuthTransactionSession(cookies);
		return null;
	}
}

export async function deleteOAuthTransactionSession(cookies: Cookies): Promise<void> {
	const sessionId = cookies.get(OAUTH_COOKIE);
	if (sessionId) await redis.del(redisKey(sessionId));
	cookies.delete(OAUTH_COOKIE, { path: '/' });
}
