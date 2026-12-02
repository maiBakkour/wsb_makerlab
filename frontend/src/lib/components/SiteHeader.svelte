<script lang="ts">
	import { page } from '$app/state';
	import { SITE_URL } from '$source';
	import { homeHref } from '$lib/links';
	import Wordmark from './Wordmark.svelte';

	let scrolled = $state(false);
	const onHome = $derived(page.route.id === '/');

	/**
	 * The company site's own sections, so moving between swbai.com and the
	 * projects feels like one site: the same order, and "المشاريع" is the tab
	 * the company menu links here with.
	 */
	const company = [
		{ href: '/products', label: 'المنتجات' },
		{ href: '/makerspace', label: 'مساحة الصنّاع' },
		{ href: '/company', label: 'من نحن' }
	];
</script>

<svelte:window onscroll={() => (scrolled = window.scrollY > 8)} />

<header
	class="sticky top-0 z-50 h-[var(--header-h)] transition-colors duration-300 {scrolled ? 'sm:backdrop-blur' : ''}"
	style:background-color={scrolled ? 'var(--surface-scrim)' : 'var(--color-page)'}
>
	<div class="mx-auto flex h-full max-w-[var(--shell-max)] items-center gap-6 px-4 lg:px-8">
		<a href={homeHref()} aria-label="مشاريع مختبر الصنّاع من SWB AI"><Wordmark /></a>

		<nav class="hidden items-center gap-1 text-sm lg:flex" aria-label="أقسام موقع SWB AI">
			{#each company as c (c.href)}
				<a href="{SITE_URL}{c.href}" class="rounded-md px-3 py-1.5 text-muted transition-colors hover:text-ink">{c.label}</a>
			{/each}
			<a
				href={homeHref()}
				class="relative rounded-md px-3 py-1.5 {onHome ? 'font-medium text-ink' : 'text-ink'}"
				aria-current={onHome ? 'page' : undefined}
			>
				المشاريع
				<span class="glow-line absolute inset-x-3 -bottom-0.5"></span>
			</a>
		</nav>

	</div>
	<span class="glow-line absolute inset-x-0 bottom-0 transition-opacity" class:opacity-0={!scrolled}></span>
</header>
