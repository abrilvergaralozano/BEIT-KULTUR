<script>
	import '#lib/styles/global.css';
	import favicon from '#lib/assets/favicon.svg';
	import Header from '#lib/components/Header.svelte';
	import Footer from '#lib/components/Footer.svelte';
	import RaindropCursor from '#lib/components/RaindropCursor.svelte';
	import { page } from '$app/state';

	let { children, data } = $props();
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

<a href="#main" class="skip-link">Skip to main content</a>

<RaindropCursor />

<Header isVolunteer={data.isVolunteer} isAdmin={data.isAdmin} />

<main id="main" tabindex="-1">
	{#key page.url.pathname}
		<div class="page-enter">
			{@render children()}
		</div>
	{/key}
</main>

<Footer />
