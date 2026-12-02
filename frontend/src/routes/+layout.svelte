<script lang="ts">
	import './layout.css';
	import favicon from '$lib/assets/favicon.svg';
	import interLatin from '$lib/assets/fonts/inter-latin-400-700.woff2';
	import cairoArabic from '$lib/assets/fonts/cairo-arabic-400-700.woff2';
	import tajawalArabic from '$lib/assets/fonts/tajawal-arabic-400.woff2';
	import SiteHeader from '$lib/components/SiteHeader.svelte';
	import SiteFooter from '$lib/components/SiteFooter.svelte';

	let { children } = $props();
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
		{@render children()}
	</main>
	<SiteFooter />
</div>
