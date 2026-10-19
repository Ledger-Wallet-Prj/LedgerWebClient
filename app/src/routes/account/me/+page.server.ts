// account/me/+page.server.ts
import { redirect } from '@sveltejs/kit';
import { env } from '$env/dynamic/private';
import { deleteAuthenticatedSession } from '$lib/server/auth/sessions/authenticatedSession';
import type { PageServerLoad } from './$types';

export interface Customer {
	customerId: string;
	firstName: string;
	lastName: string;
	email: string;
	emailConfirmed: boolean;
	phoneNumber: string;
	phoneNumberConfirmed: boolean;
	address: string | null;
	status: 'Active' | 'Suspended' | 'Closed';
	createdAt: string;
}

export const load: PageServerLoad = async ({ locals, fetch, cookies }) => {
	// hooks.server.ts guarantees a session on /account, this just narrows the type.
	const session = locals.session!;

	const res = await fetch('http://localhost:8082/api/identity/customers/me', {
		headers: { Authorization: `Bearer ${session.accessToken}` }
	});

	// if (res.status === 401) {
	// 	// The API rejected the token: drop the stale session and sign in again.
	// 	await deleteAuthenticatedSession(cookies);
	// 	throw redirect(302, '/auth/login');
	// }

	if (res.status === 401) {
		// A persistent 401 is a configuration problem. Deleting the session and
		// re-logging in just loops, so surface it instead.
		console.error('API 401, www-authenticate:', res.headers.get('www-authenticate'));

		const payload = JSON.parse(
			Buffer.from(session.accessToken.split('.')[1], 'base64url').toString()
		);

		console.error('token claims:', {
			iss: payload.iss,
			aud: payload.aud,
			azp: payload.azp,
			exp: new Date(payload.exp * 1000).toISOString(),
			role: payload.role,
			realm_access: payload.realm_access
		});

		// return { customer: null as Customer | null, error: 'The API rejected your access token.' };
	}

	// if (res.status === 404) {
	// 	// The customer row is created asynchronously (outbox -> Debezium -> Kafka),
	// 	// so it may not exist for a few seconds after signup.
	// 	return { customer: null as Customer | null, error: null as string | null };
	// }

	if (res.status === 404) {
		console.error('API 404 body:', await res.text());
		return { customer: null as Customer | null, error: null as string | null };
	}

	if (!res.ok) {
		return { customer: null as Customer | null, error: 'Could not load your profile.' };
	}

	return { customer: (await res.json()) as Customer, error: null as string | null };
};
