<script lang="ts">
	import './layout.css';
	import favicon from '$lib/assets/favicon.svg';
	import interLatin from '$lib/assets/fonts/inter-latin-400-700.woff2';
	import cairoArabic from '$lib/assets/fonts/cairo-arabic-400-700.woff2';
	import tajawalArabic from '$lib/assets/fonts/tajawal-arabic-400.woff2';
	import SiteHeader from '$lib/components/SiteHeader.svelte';
	import SiteFooter from '$lib/components/SiteFooter.svelte';
	import { page } from '$app/state';
	import { afterNavigate, goto } from '$app/navigation';
	import { seen } from '$lib/nav.svelte';
	import { loginHref } from '$lib/links';
	import { onMount } from 'svelte';
	import { loadCard, restore, session } from '$lib/session.svelte';

	let { children } = $props();

	onMount(restore);
	// The member's card, once per sign-in: the hub, the header and the profile all read it.
	$effect(() => {
		if (session.user && session.card === undefined) loadCard().catch(() => {});
	});

	afterNavigate(() => seen(page.url.hash || page.url.pathname + page.url.search));

	// The community (hub, projects, card, profile) is for members only: an SWB
	// AI site account. The Maker Lab page on the SWB AI site stays public; its
	// «المجتمع» button leads here, and here leads to sign-in first.
	const id = $derived(page.route.id ?? '');
	const members = $derived(['/community', '/projects', '/profile'].some((r) => id.startsWith(r)));
	const blocked = $derived(members && !session.user);
	$effect(() => {
		if (session.ready && blocked) {
			const here = page.url.hash || page.url.pathname + page.url.search;
			goto(loginHref(here), { replaceState: true });
		}
	});
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	<link rel="preload" href={interLatin} as="font" type="font/woff2" crossorigin="anonymous" />
	<link rel="preload" href={cairoArabic} as="font" type="font/woff2" crossorigin="anonymous" />
	<link rel="preload" href={tajawalArabic} as="font" type="font/woff2" crossorigin="anonymous" />
</svelte:head>

<div class="flex min-h-dvh flex-col">
	<SiteHeader />
	<main class="flex-1">
		{#if !blocked}
			{@render children()}
		{:else}
			<div class="grid min-h-[50vh] place-items-center" aria-busy="true">
				<span class="h-6 w-6 animate-spin rounded-full border-2 border-line border-t-ink"></span>
			</div>
		{/if}
	</main>
	<SiteFooter />
</div>
