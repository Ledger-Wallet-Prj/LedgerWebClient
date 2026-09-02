// See https://svelte.dev/docs/kit/types#app.d.ts

import type { AuthenticatedSession } from '$lib/server/auth/sessions/authenticatedSession';

// for information about these interfaces
declare global {
	namespace App {
		// interface Error {}
		interface Locals { session: AuthenticatedSession | null; }
		// interface PageData {}
		// interface PageState {}
		// interface Platform {}
	}
}

export {};
