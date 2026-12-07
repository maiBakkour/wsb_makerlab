<script lang="ts">
	import { page } from '$app/state';
	import { afterNavigate } from '$app/navigation';
	import { tick } from 'svelte';
	import { openContribute } from '$lib/contribute.svelte';
	import { provideMembers } from '$lib/members';
	import { PROJECT_STATUS, TABS, date } from '$lib/labels';
	import { communityHref, projectsHref, query, registry, tabHref } from '$lib/links';
	import Badge from '$lib/components/Badge.svelte';
	import Icon from '$lib/components/Icon.svelte';
	import LabBadge from '$lib/components/LabBadge.svelte';
	import ProjectArt from '$lib/components/ProjectArt.svelte';
	import ContributeDialog from '$lib/components/ContributeDialog.svelte';
	import SpecTab from '$lib/components/project/SpecTab.svelte';
	import FilesTab from '$lib/components/project/FilesTab.svelte';
	import CommunityTab from '$lib/components/project/CommunityTab.svelte';
	import TeamTab from '$lib/components/project/TeamTab.svelte';

	let { data } = $props();

	const p = $derived(data.project);
	const d = $derived(data.details);
	const st = $derived(PROJECT_STATUS[p.status]);
	const reg = $derived(d ? registry(d) : {});
	provideMembers(() => data.members);

	/** Where the project is: the stage in progress, or the last one finished. */
	const progress = $derived.by(() => {
		if (!d) return null;
		const done = d.stages.filter((s) => s.status === 'done').length;
		const current = d.stages.find((s) => s.status === 'in-progress') ?? d.stages[done - 1];
		return { done, total: d.stages.length, current };
	});

	const counts = $derived<Record<string, number>>(
		d ? { community: d.threads.length, team: d.team.length } : {}
	);

	/* -------------------------------------------------------------------------
	   The tab bar sits right under a short hero and sticks under the site
	   header once scrolled to. While it is stuck it also shows the project's
	   name, so the reader never loses which project they are in.

	   A tab switch keeps the bar where it was (pinned, if it was pinned) instead
	   of letting the page jump. `lastY` is taken on the click itself, because on
	   the hash router the browser has already moved the page by the time any
	   navigation hook runs.
	------------------------------------------------------------------------- */
	let tabsEl: HTMLElement | undefined = $state();
	let tabsAnchor: HTMLElement | undefined = $state();
	let stuck = $state(false);
	let lastY = 0;

	$effect(() => {
		const remember = () => (lastY = window.scrollY);
		document.addEventListener('click', remember, true);
		return () => document.removeEventListener('click', remember, true);
	});

	$effect(() => {
		if (!tabsAnchor || !tabsEl) return;
		const header = parseFloat(getComputedStyle(tabsEl).top) || 0;
		const io = new IntersectionObserver(([e]) => (stuck = !e.isIntersecting && e.boundingClientRect.top < header + 1), {
			rootMargin: `-${header + 1}px 0px 0px 0px`
		});
		io.observe(tabsAnchor);
		return () => io.disconnect();
	});

	afterNavigate(async ({ type }) => {
		await tick();
		const id = query(page.url).get('focus');
		const el = id ? document.getElementById(id) : null;
		if (el) {
			if (el instanceof HTMLDetailsElement) el.open = true;
			el.closest('details')?.setAttribute('open', '');
			await tick();
			el.scrollIntoView({ behavior: 'smooth', block: 'center' });
			el.classList.remove('is-focused');
			void el.offsetWidth;
			el.classList.add('is-focused');
			return;
		}
		if (type !== 'enter' && tabsEl && tabsAnchor) {
			const header = parseFloat(getComputedStyle(tabsEl).top) || 0;
			const pin = tabsAnchor.getBoundingClientRect().top + window.scrollY - header;
			const y = lastY >= pin - 1 ? pin : lastY;
			window.scrollTo({ top: y, behavior: 'instant' });
			requestAnimationFrame(() => window.scrollTo({ top: y, behavior: 'instant' }));
		}
	});
</script>

<svelte:head>
	<title>{p.name} · مختبر الصنّاع · SWB AI</title>
	<meta name="description" content={p.summary} />
</svelte:head>

<!-- A short hero: what it is, where it stands, what to do. Everything else lives in the tabs. -->
<section class="bg-surface pt-5 pb-6 sm:pt-6">
	<div class="mx-auto max-w-[var(--shell-max)] px-4 lg:px-8">
		<nav class="flex items-center gap-1.5 text-sm text-muted" aria-label="مسار التنقل">
			<a href={communityHref()} class="hover:text-ink">المجتمع</a>
			<Icon name="next" size={14} />
			<a href={projectsHref()} class="hover:text-ink">المشاريع</a>
			<Icon name="next" size={14} />
			<span class="truncate text-ink">{p.name}</span>
		</nav>

		<div class="mt-5 flex flex-col gap-5 sm:flex-row sm:items-center sm:gap-6">
			<ProjectArt project={p} class="hidden aspect-[4/3] shrink-0 rounded-xl border border-line sm:block sm:w-44 lg:w-52" />

			<div class="min-w-0 flex-1">
				<div class="flex flex-wrap items-center gap-2">
					<Badge label={st[0]} tone={st[1]} />
					{#if p.lab}<LabBadge />{:else if p.owner}<span class="text-xs text-muted">مشروع مجتمعي · {p.owner}</span>{/if}
					<span class="text-xs text-muted">· آخر تحديث {date(p.updated)}</span>
				</div>
				<h1 class="mt-2.5 font-display text-2xl leading-tight text-ink sm:text-3xl">{p.name}</h1>
				<p class="mt-1.5 max-w-2xl text-sm text-muted sm:text-base">{p.summary}</p>
			</div>

			<div class="flex shrink-0 flex-col gap-3 sm:w-64">
				{#if progress && progress.current}
					<div>
						<div class="flex items-baseline justify-between gap-3 text-xs">
							<a class="truncate text-ink hover:underline" href={tabHref(p.id, 'files', { focus: progress.current.id })}>
								الآن: {progress.current.title}
							</a>
							<span class="tech shrink-0 text-muted">{progress.done}/{progress.total}</span>
						</div>
						<div class="mt-1.5 h-1.5 overflow-hidden rounded-full bg-paper">
							<div class="h-full rounded-full bg-ink" style:width="{(progress.done / progress.total) * 100}%"></div>
						</div>
					</div>
				{/if}
				<div class="flex gap-2">
					{#if d}
						<a class="btn-primary flex-1 px-3" href={tabHref(p.id, 'files', { s: 'docs', t: 'skill' })} data-sveltekit-noscroll>
							ابدأ التعلّم
						</a>
					{/if}
					<button class="btn-ghost flex-1 px-3" onclick={() => openContribute(d ? 'edit' : 'file')}>
						<Icon name="edit" size={16} /> ساهم
					</button>
				</div>
			</div>
		</div>
	</div>
</section>

{#if d}
	<div bind:this={tabsAnchor} aria-hidden="true"></div>
	<nav
		bind:this={tabsEl}
		class="sticky top-[calc(var(--header-h)+2.75rem+1px)] z-40 border-b border-line bg-surface/95 backdrop-blur transition-shadow {stuck
			? 'shadow-[0_6px_16px_-12px_rgba(28,28,30,0.35)]'
			: ''}"
		aria-label="أقسام المشروع"
	>
		<div class="mx-auto flex h-[var(--tabs-h)] max-w-[var(--shell-max)] items-stretch gap-4 px-4 lg:px-8">
			<div class="no-bar flex flex-1 gap-1 overflow-x-auto">
				{#each TABS as t (t.key)}
					{@const active = data.tab === t.key}
					<a
						href={tabHref(p.id, t.key)}
						data-sveltekit-noscroll
						aria-current={active ? 'page' : undefined}
						class="relative flex shrink-0 items-center gap-1.5 px-3 text-sm transition-colors {active
							? 'font-semibold text-ink'
							: 'text-muted hover:text-ink'}"
					>
						{t.label}
						{#if counts[t.key]}
							<span class="tech rounded-full bg-paper px-1.5 text-[11px] leading-5 text-muted">{counts[t.key]}</span>
						{/if}
						{#if active}<span class="glow-line absolute inset-x-2 bottom-0"></span>{/if}
					</a>
				{/each}
			</div>
			<!-- Only while stuck: which project this is, without scrolling back up. -->
			<div
				class="hidden items-center gap-2.5 text-sm transition-opacity duration-200 md:flex {stuck
					? 'opacity-100'
					: 'pointer-events-none opacity-0'}"
				aria-hidden={!stuck}
			>
				<span class="max-w-[16rem] truncate font-medium text-ink">{p.name}</span>
				<button class="btn-ghost btn-sm" tabindex={stuck ? 0 : -1} onclick={() => openContribute('edit')}>ساهم</button>
			</div>
		</div>
	</nav>

	<section class="min-h-[70vh] bg-paper py-8 sm:py-10">
		<div class="mx-auto max-w-[var(--shell-max)] px-4 lg:px-8">
			{#if data.tab === 'spec'}
				<SpecTab {p} {d} />
			{:else if data.tab === 'files'}
				<FilesTab slug={p.id} {d} {reg} />
			{:else if data.tab === 'community'}
				<CommunityTab slug={p.id} {d} {reg} />
			{:else}
				<TeamTab slug={p.id} {d} {reg} />
			{/if}
		</div>
	</section>
{:else}
	<section class="border-t border-line bg-paper py-14">
		<div class="mx-auto max-w-[var(--shell-max)] px-4 lg:px-8">
			<div class="card mx-auto max-w-xl p-8 text-center">
				<span class="accent-rule mx-auto"></span>
				<h2 class="mt-5 font-display text-xl text-ink">هذا المشروع قيد التوثيق</h2>
				<p class="mt-2 text-muted">ستظهر هنا الملفات والمهارات مع تقدّم العمل. هل عندك ما تضيفه؟</p>
				<button class="btn-primary mt-6" onclick={() => openContribute('file')}>ساهم في التوثيق</button>
			</div>
		</div>
	</section>
{/if}

<ContributeDialog project={p} {reg} />
