<script lang="ts">
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<main class="wrap">
	{#if data.user}
		<p>Signed in as {data.user.name ?? data.user.email}</p>

		<div class="actions">
			<a href="/account/me">My account</a>

			<form method="POST" action="/auth/logout" data-sveltekit-reload>
				<button type="submit">Sign out</button>
			</form>
		</div>
	{:else}
		<p>Continue to your account</p>

		<div class="actions">
			<a href="/auth/login" data-sveltekit-reload> Log in </a>
			<a href="/auth/signup/customer" data-sveltekit-reload> Sign up </a>
		</div>
	{/if}
</main>

<style>
	.wrap {
		max-width: 32rem;
		margin: 4rem auto;
		padding: 0 1rem;
		text-align: center;
		font-family: system-ui, sans-serif;
	}

	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem;
		justify-content: center;
		margin-top: 1.5rem;
	}

	.actions a,
	.actions button {
		padding: 0.6rem 1.2rem;
		border-radius: 0.4rem;
		text-decoration: none;
		border: 1px solid #ccc;
		color: #111;
		background: #fff;
		font: inherit;
		cursor: pointer;
	}

	.actions a:first-child {
		background: #111;
		color: #fff;
		border-color: #111;
	}
</style>