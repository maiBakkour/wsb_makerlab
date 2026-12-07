<script lang="ts">
	import { page } from '$app/state';
	import { SITE_URL } from '$source';
	import { communityHref, loginHref, profileHref, projectsHref } from '$lib/links';
	import { initials, session } from '$lib/session.svelte';
	import SwbLockup from './SwbLockup.svelte';
	import { back } from '$lib/nav.svelte';

	/**
	 * The company site's header, as it would look with this inside it: the SWB AI
	 * lockup and its sections, with "المختبر" active because the community and
	 * the projects live under the Maker Lab. Below it, on community pages, the
	 * community's own sections.
	 */
	let scrolled = $state(false);
	const id = $derived(page.route.id ?? '');
	const inCommunity = $derived(id.startsWith('/community') || id.startsWith('/projects') || id.startsWith('/profile'));

	const company = [
		{ href: '/products', label: 'المنتجات' },
		{ href: '/makerspace', label: 'مساحة الصنّاع' }
	];

	const sub = $derived([
		{ href: communityHref(), label: 'نظرة عامة', on: id === '/community' },
		{ href: projectsHref(), label: 'المشاريع', on: id.startsWith('/projects') },
		{ href: communityHref('talk'), label: 'النقاشات', on: false },
		{ href: communityHref('makers'), label: 'الصنّاع', on: false },
		{ href: communityHref('challenges'), label: 'التحديات', on: false }
	]);
</script>

<svelte:window onscroll={() => (scrolled = window.scrollY > 8)} />

<header
	class="sticky top-0 z-50 transition-colors duration-300 {scrolled ? 'sm:backdrop-blur' : ''}"
	style:background-color={scrolled ? 'var(--surface-scrim)' : 'var(--color-page)'}
>
	<div class="mx-auto flex h-[var(--header-h)] max-w-[var(--shell-max)] items-center gap-6 px-4 lg:px-8">
		<a href="{SITE_URL}/" aria-label="SWB AI" class="text-ink"><SwbLockup class="h-7 w-auto lg:h-9" /></a>

		<nav class="hidden items-center gap-1 text-sm lg:flex" aria-label="القائمة الرئيسية">
			{#each company as c (c.href)}
				<a href="{SITE_URL}{c.href}" class="rounded-md px-3 py-1.5 text-muted transition-colors hover:text-ink">{c.label}</a>
			{/each}
			<a href="{SITE_URL}/makerlab" class="relative rounded-md px-3 py-1.5 font-medium text-ink">
				المختبر
				<span class="glow-line absolute inset-x-3 -bottom-0.5"></span>
			</a>
			<a href="{SITE_URL}/company" class="rounded-md px-3 py-1.5 text-muted transition-colors hover:text-ink">من نحن</a>
		</nav>

		{#if session.user}
			<a href={profileHref()} class="ms-auto flex items-center gap-2 rounded-full border border-line bg-surface py-1 ps-1 pe-3 text-sm text-ink transition-colors hover:border-ink" title="بروفايلي">
				<span class="grid h-7 w-7 place-items-center rounded-full bg-graphite text-xs font-semibold text-white">{initials(session.user.fullName)}</span>
				<span class="hidden max-w-[12ch] truncate sm:inline">{session.user.fullName}</span>
				{#if session.card === null}<span class="h-2 w-2 rounded-full bg-[var(--color-glow)]" title="لم تصمّم بطاقتك بعد"></span>{/if}
			</a>
		{:else}
			<a href={loginHref()} class="btn-primary btn-sm ms-auto">تسجيل الدخول</a>
		{/if}
	</div>

	{#if inCommunity}
		<div class="border-t border-line bg-surface">
			<div class="no-bar mx-auto flex h-11 max-w-[var(--shell-max)] items-stretch gap-1 overflow-x-auto px-4 lg:px-8">
				<button type="button" onclick={back} class="me-2 flex shrink-0 items-center gap-1 text-sm text-muted transition-colors hover:text-ink" aria-label="رجوع">
					<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
					رجوع
				</button>
				<span class="me-3 w-px shrink-0 self-center bg-line" style="height:1.1rem"></span>
				<a href={communityHref()} class="me-3 flex shrink-0 items-center gap-2 text-sm font-semibold text-ink">
					<span class="h-2 w-2 rounded-full bg-[var(--color-glow)]"></span>
					مجتمع مختبر الصنّاع
				</a>
				{#each sub as s (s.label)}
					<a
						href={s.href}
						class="relative flex shrink-0 items-center px-3 text-sm transition-colors {s.on ? 'font-medium text-ink' : 'text-muted hover:text-ink'}"
						aria-current={s.on ? 'page' : undefined}
					>
						{s.label}
						{#if s.on}<span class="absolute inset-x-2 bottom-0 h-[2px] rounded-full bg-ink"></span>{/if}
					</a>
				{/each}
			</div>
		</div>
	{/if}
	<span class="glow-line absolute inset-x-0 bottom-0 transition-opacity" class:opacity-0={!scrolled}></span>
</header>
