<main class="wrap">
	<p>Continue to your account</p>

	<div class="actions">
		<a href="/auth/login" data-sveltekit-reload> Log in </a>
		<a href="/auth/signup/customer" data-sveltekit-reload> Sign up </a>
	</div>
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

	.actions a {
		padding: 0.6rem 1.2rem;
		border-radius: 0.4rem;
		text-decoration: none;
		border: 1px solid #ccc;
		color: #111;
	}

	.actions a:first-child {
		background: #111;
		color: #fff;
		border-color: #111;
	}
</style>
