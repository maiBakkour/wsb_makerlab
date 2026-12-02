<script lang="ts">
	import { page } from '$app/state';
	import { openContribute } from '$lib/contribute.svelte';
	import { FILE_SECTIONS, ISSUE_STATUS, date, money, type FileSection } from '$lib/labels';
	import { itemHref, query, tabHref, type RegItem } from '$lib/links';
	import type { Details } from '$lib/types';
	import Badge from '../Badge.svelte';
	import DocsSection from './DocsSection.svelte';
	import Icon from '../Icon.svelte';

	let { slug, d, reg }: { slug: string; d: Details; reg: Record<string, RegItem> } = $props();

	/*
		One section at a time instead of four stacked ones: the Files tab was the
		longest page on the site. The section comes from `?s=`, or from the item a
		link is focusing on, so a link to "part-3" lands in Parts by itself.
	*/
	const section = $derived.by<FileSection>(() => {
		const focus = query(page.url).get('focus');
		const fromFocus = focus ? reg[focus]?.section : undefined;
		const s = query(page.url).get('s') as FileSection | null;
		return fromFocus ?? (FILE_SECTIONS.some((x) => x.key === s) ? s! : 'stages');
	});

	const counts: Record<FileSection, number> = $derived({
		stages: d.stages.length,
		parts: d.parts.length,
		docs: d.files.length + d.refs.length + d.skills.length,
		issues: d.issues.length
	});

	// Stages
	const STAGE_FIELDS = [
		['did', 'ماذا فعلنا'],
		['why', 'لماذا'],
		['tools', 'الأدوات'],
		['result', 'النتيجة'],
		['problem', 'المشكلة التي ظهرت'],
		['next', 'الخطوة التالية'],
		['learned', 'ماذا تعلّمنا']
	] as const;

	// Parts
	let partFilter = $state<'' | 'req' | 'opt'>('');
	const parts = $derived(
		d.parts.filter((x) => !partFilter || (partFilter === 'req' ? x.required : !x.required))
	);
	const totalRequired = $derived(d.parts.filter((x) => x.required).reduce((s, x) => s + x.price * x.qty, 0));


	// Issues
	const threadsFor = (id: string) => d.threads.filter((t) => t.issue === id).length;
</script>

<!-- The four parts of the tab, as one segmented row. -->
<div class="no-bar -mx-4 flex gap-2 overflow-x-auto px-4 lg:mx-0 lg:px-0">
	{#each FILE_SECTIONS as s (s.key)}
		<a
			class="chip"
			href={tabHref(slug, 'files', s.key === 'stages' ? {} : { s: s.key })}
			data-sveltekit-noscroll
			aria-current={section === s.key ? 'true' : undefined}
		>
			{s.label}
			<span class="tech text-[11px] opacity-60">{counts[s.key]}</span>
		</a>
	{/each}
</div>

<div class="mt-8">
	{#if section === 'stages'}
		<!-- One compact row per stage: number, name, date, arrow. The arrow opens the details. -->
		<ol class="card overflow-hidden">
			{#each d.stages as s, i (s.id)}
				{@const issues = d.issues.filter((x) => x.stage === s.id)}
				<li class="border-b border-line last:border-b-0">
					<details id={s.id} class="group scroll-mt-40 open:bg-paper/50">
						<summary class="flex h-11 items-center gap-3 px-4 transition-colors hover:bg-paper">
							<span class="tech w-5 shrink-0 text-center text-xs text-muted">{i + 1}</span>
							<span class="min-w-0 flex-1 truncate text-[15px] font-medium text-ink">{s.title}</span>
							<span class="shrink-0 text-xs text-muted">{date(s.date)}</span>
							<Icon name="down" size={17} class="shrink-0 text-muted transition-transform group-open:rotate-180" />
						</summary>

						<div class="px-4 pt-1 pb-4 ps-12 sm:pe-6">
							<dl class="grid gap-x-8 gap-y-4 md:grid-cols-2">
								{#each STAGE_FIELDS as [key, label] (key)}
									{@const val = key === 'tools' ? s.tools?.join('، ') : s[key]}
									{#if val}
										<div class={key === 'problem' ? 'rounded-lg bg-warn/5 p-3 md:col-span-1' : ''}>
											<dt class="label {key === 'problem' ? 'text-warn' : ''}">{label}</dt>
											<dd class="mt-1 text-sm leading-relaxed text-ink">{val}</dd>
										</div>
									{/if}
								{/each}
							</dl>
							<div class="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
								{#each d.files.filter((f) => f.stage === s.id) as f (f.id)}
									<a class="link inline-flex items-center gap-1.5" href={itemHref(slug, reg, f.id)}>
										<Icon name="doc" size={15} /> {f.title}
									</a>
								{/each}
								{#each issues as x (x.id)}
									<a class="link inline-flex items-center gap-1.5" href={itemHref(slug, reg, x.id)}>
										<Icon name="bug" size={15} /> {x.title}
									</a>
								{/each}
								<button class="ms-auto inline-flex items-center gap-1.5 text-muted hover:text-ink" onclick={() => openContribute('edit', s.id)}>
									<Icon name="edit" size={15} /> اقترح تعديلًا
								</button>
							</div>
						</div>
					</details>
				</li>
			{/each}
		</ol>
	{:else if section === 'parts'}
		<div class="flex flex-wrap items-center gap-2">
			<button class="chip" aria-pressed={partFilter === ''} onclick={() => (partFilter = '')}>الكل</button>
			<button class="chip" aria-pressed={partFilter === 'req'} onclick={() => (partFilter = 'req')}>ضرورية</button>
			<button class="chip" aria-pressed={partFilter === 'opt'} onclick={() => (partFilter = 'opt')}>اختيارية</button>
			<p class="ms-auto text-sm text-muted">
				تكلفة القطع الضرورية <span class="tech font-medium text-ink">{money(totalRequired)}</span>
			</p>
		</div>

		<!-- Table from md up, a stack of rows below it. Same data, no sideways scroll. -->
		<div class="card mt-5 overflow-hidden">
			<table class="hidden w-full text-sm md:table">
				<thead class="bg-paper/60 text-start text-xs text-muted">
					<tr>
						<th class="px-5 py-3 text-start font-medium">القطعة</th>
						<th class="px-3 py-3 text-start font-medium">العدد</th>
						<th class="px-3 py-3 text-start font-medium">السعر</th>
						<th class="px-3 py-3 text-start font-medium">البديل</th>
						<th class="px-3 py-3 text-start font-medium">المرحلة</th>
						<th class="px-5 py-3"><span class="sr-only">الرابط</span></th>
					</tr>
				</thead>
				<tbody class="divide-y divide-line">
					{#each parts as x (x.id)}
						<tr id={x.id} class="scroll-mt-40 border-line">
							<td class="px-5 py-3.5">
								<span class="flex items-center gap-2 font-medium text-ink">
									{x.name}
									{#if !x.required}<span class="rounded bg-paper px-1.5 text-[11px] font-normal text-muted">اختيارية</span>{/if}
								</span>
								<span class="text-xs text-muted">{x.fn}</span>
							</td>
							<td class="tech px-3 py-3.5">{x.qty}×</td>
							<td class="tech px-3 py-3.5">{money(x.price * x.qty)}</td>
							<td class="px-3 py-3.5 text-muted">{x.alt || '—'}</td>
							<td class="px-3 py-3.5">
								{#if x.stage && reg[x.stage]}
									<a class="link font-normal" href={itemHref(slug, reg, x.stage)}>{reg[x.stage].label}</a>
								{/if}
							</td>
							<td class="px-5 py-3.5 text-end">
								{#if x.url}
									<a class="inline-flex text-muted hover:text-ink" href={x.url} target="_blank" rel="noopener" aria-label="مصدر {x.name}">
										<Icon name="external" size={16} />
									</a>
								{/if}
							</td>
						</tr>
					{/each}
				</tbody>
			</table>

			<ul class="divide-y divide-line md:hidden">
				{#each parts as x (x.id)}
					<li id={x.id} class="scroll-mt-40 p-4">
						<div class="flex items-start justify-between gap-3">
							<div>
								<p class="font-medium text-ink">{x.name}</p>
								<p class="text-xs text-muted">{x.fn}{x.required ? '' : ' · اختيارية'}</p>
							</div>
							<p class="tech text-sm text-ink">{x.qty}× · {money(x.price * x.qty)}</p>
						</div>
						{#if x.alt}<p class="mt-2 text-xs text-muted">البديل: {x.alt}</p>{/if}
						{#if x.stage && reg[x.stage]}
							<a class="link mt-1 inline-block text-xs font-normal" href={itemHref(slug, reg, x.stage)}>{reg[x.stage].label}</a>
						{/if}
					</li>
				{/each}
			</ul>
		</div>
	{:else if section === 'docs'}
		<DocsSection {slug} {d} {reg} />
	{:else}
		<ul class="grid gap-4 lg:grid-cols-2">
			{#each d.issues as x (x.id)}
				{@const st = ISSUE_STATUS[x.status]}
				{@const n = threadsFor(x.id)}
				<li id={x.id} class="card flex scroll-mt-40 flex-col p-5 sm:p-6">
					<div class="flex items-start justify-between gap-3">
						<h3 class="font-semibold text-ink">{x.title}</h3>
						<Badge label={st[0]} tone={st[1]} />
					</div>
					{#if reg[x.stage]}
						<p class="mt-1 text-xs text-muted">
							ظهر في <a class="link font-normal" href={itemHref(slug, reg, x.stage)}>{reg[x.stage].label}</a>
						</p>
					{/if}
					<dl class="mt-4 grid gap-3 sm:grid-cols-2">
						<div class="rounded-lg bg-paper p-3">
							<dt class="label">السبب</dt>
							<dd class="mt-1 text-sm leading-relaxed text-ink">{x.cause}</dd>
						</div>
						<div class="rounded-lg p-3 {x.status === 'solved' ? 'bg-success/5' : 'bg-warn/5'}">
							<dt class="label {x.status === 'solved' ? 'text-success' : 'text-warn'}">الحل</dt>
							<dd class="mt-1 text-sm leading-relaxed text-ink">{x.fix}</dd>
						</div>
					</dl>
					<div class="mt-auto pt-5">
						<div class="flex flex-wrap gap-2">
							<a class="btn-ghost btn-sm" href={tabHref(slug, 'community', { issue: x.id })}>
								<Icon name="chat" size={16} /> ناقش
								{#if n}<span class="tech text-xs text-muted">{n}</span>{/if}
							</a>
							{#if x.status === 'open'}
								<button class="btn-ghost btn-sm" onclick={() => openContribute('solution', x.id)}>
									<Icon name="plus" size={16} /> اقترح حلًا
								</button>
							{/if}
						</div>
					</div>
				</li>
			{/each}
		</ul>
	{/if}
</div>
