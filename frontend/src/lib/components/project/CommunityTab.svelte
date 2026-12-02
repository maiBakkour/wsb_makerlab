<script lang="ts">
	import { page } from '$app/state';
	import { nameOf, useMembers } from '$lib/members';
	import { openContribute } from '$lib/contribute.svelte';
	import { ISSUE_STATUS, THREAD_TYPE, date } from '$lib/labels';
	import { itemHref, query, tabHref, type RegItem } from '$lib/links';
	import type { Details, ThreadType } from '$lib/types';
	import Badge from '../Badge.svelte';
	import Icon from '../Icon.svelte';

	let { slug, d, reg }: { slug: string; d: Details; reg: Record<string, RegItem> } = $props();
	const members = useMembers();
	const memberName = (k: string) => nameOf(members(), k);

	/** "Discuss" on an issue lands here as `?issue=issue-1`. */
	const issue = $derived(query(page.url).get('issue'));
	const issueItem = $derived(issue ? d.issues.find((x) => x.id === issue) : undefined);

	let type = $state<ThreadType | ''>('');
	const types = $derived(
		(Object.keys(THREAD_TYPE) as ThreadType[])
			.map((k) => [k, d.threads.filter((t) => t.type === k).length] as const)
			.filter(([, n]) => n)
	);
	const threads = $derived(
		d.threads.filter((t) => (issueItem ? t.issue === issueItem.id : !type || t.type === type))
	);
</script>

<div class="flex flex-wrap items-center gap-3">
	{#if issueItem}
		<div class="flex flex-1 flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-sky-line bg-sky px-4 py-2.5 text-sm">
			<Icon name="bug" size={16} />
			<span>النقاشات حول: <b class="font-medium">{issueItem.title}</b></span>
			<a class="link ms-auto" href={tabHref(slug, 'community')} data-sveltekit-noscroll>كل المواضيع</a>
		</div>
	{:else}
		<div class="no-bar -mx-4 flex flex-1 gap-2 overflow-x-auto px-4 lg:mx-0 lg:px-0">
			<button class="chip" aria-pressed={type === ''} onclick={() => (type = '')}>
				الكل <span class="tech text-[11px] opacity-60">{d.threads.length}</span>
			</button>
			{#each types as [k, n] (k)}
				<button class="chip" aria-pressed={type === k} onclick={() => (type = k)}>
					{THREAD_TYPE[k]} <span class="tech text-[11px] opacity-60">{n}</span>
				</button>
			{/each}
		</div>
	{/if}
	<button class="btn-primary" onclick={() => openContribute(issueItem ? 'solution' : 'question', issueItem?.id ?? '')}>
		<Icon name="plus" size={16} /> {issueItem ? 'اقترح حلًا' : 'اطرح سؤالًا'}
	</button>
</div>

{#if threads.length}
	<ul class="mt-6 space-y-3">
		{#each threads as t (t.id)}
			<li id={t.id} class="card scroll-mt-40 p-5 sm:p-6">
				<div class="flex flex-wrap items-center gap-2">
					<span class="rounded-full bg-paper px-2.5 py-0.5 text-xs font-medium text-ink">{THREAD_TYPE[t.type]}</span>
					{#if t.status}
						{@const st = ISSUE_STATUS[t.status]}
						<Badge label={st[0] === 'مفتوحة' ? 'مفتوح' : 'محلول'} tone={st[1]} />
					{/if}
					{#if t.issue && reg[t.issue] && !issueItem}
						<a class="link ms-auto inline-flex items-center gap-1 text-xs font-normal" href={itemHref(slug, reg, t.issue)}>
							<Icon name="bug" size={14} /> {reg[t.issue].label}
						</a>
					{/if}
				</div>
				<h3 class="mt-3 font-semibold text-ink">{t.title}</h3>
				<p class="mt-1 text-sm leading-relaxed text-ink/80">{t.body}</p>
				<p class="mt-3 text-xs text-muted">{memberName(t.author)} · {date(t.date)}</p>

				{#if t.replies.length}
					<details class="group mt-4 border-t border-line pt-3">
						<summary class="inline-flex items-center gap-1.5 text-sm font-medium text-accent hover:text-ink">
							{t.replies.length === 1 ? 'رد واحد' : `${t.replies.length} ردود`}
							<Icon name="down" size={15} class="transition-transform group-open:rotate-180" />
						</summary>
						<ul class="mt-3 space-y-3">
							{#each t.replies as r, i (i)}
								<li class="rounded-xl bg-paper p-4">
									<p class="flex flex-wrap items-center gap-2 text-sm">
										<b class="font-semibold text-ink">{memberName(r.author)}</b>
										{#if r.role}<span class="text-xs text-muted">{r.role}</span>{/if}
										{#each r.tags ?? [] as tag (tag)}
											<Badge label={tag} tone="success" />
										{/each}
									</p>
									<p class="mt-1.5 text-sm leading-relaxed text-ink">{r.body}</p>
								</li>
							{/each}
						</ul>
					</details>
				{:else}
					<p class="mt-4 border-t border-line pt-3 text-sm text-muted">لا ردود بعد. كن أول من يجيب.</p>
				{/if}
			</li>
		{/each}
	</ul>
{:else}
	<div class="card mt-6 p-10 text-center text-muted">
		لا نقاشات هنا بعد. <button class="link" onclick={() => openContribute('question', issueItem?.id ?? '')}>ابدأ أول موضوع</button>
	</div>
{/if}
