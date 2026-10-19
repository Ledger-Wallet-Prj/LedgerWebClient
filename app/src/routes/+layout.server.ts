import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = async ({ locals }) => ({
	user: locals.session ? { name: locals.session.name ?? null, email: locals.session.email ?? null } : null
});