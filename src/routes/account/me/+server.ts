import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ locals }) => {
	const session = locals.session;

	// This should never be reached without a session because
	// hooks.server.ts protects /account/*.
	if (!session) return new Response('Unauthorized', { status: 401 });

	return Response.json({
		sub: session.sub,
		email: session.email,
		name: session.name,
		expiresAt: session.expiresAt,
		createdAt: session.createdAt
	});
};
