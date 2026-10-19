<script lang="ts">
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	let customer = $derived(data.customer);
</script>

<main class="mx-auto max-w-xl p-6">
	<h1 class="mb-4 text-2xl font-semibold">My account</h1>

	{#if data.error}
		<p class="text-red-600">{data.error}</p>
	{:else if !customer}
		<p>Your profile is still being set up. Please refresh in a few seconds.</p>
	{:else}
		<dl class="grid grid-cols-[10rem_1fr] gap-y-2">
			<dt class="font-medium">Name</dt>
			<dd>{customer.firstName} {customer.lastName}</dd>

			<dt class="font-medium">Email</dt>
			<dd>{customer.email} {customer.emailConfirmed ? '(verified)' : '(unverified)'}</dd>

			<dt class="font-medium">Phone</dt>
			<dd>{customer.phoneNumber} {customer.phoneNumberConfirmed ? '(verified)' : '(unverified)'}</dd>

			<dt class="font-medium">Address</dt>
			<dd>{customer.address ?? '—'}</dd>

			<dt class="font-medium">Status</dt>
			<dd>{customer.status}</dd>

			<dt class="font-medium">Member since</dt>
			<dd>{new Date(customer.createdAt).toLocaleDateString()}</dd>
		</dl>
	{/if}
</main>