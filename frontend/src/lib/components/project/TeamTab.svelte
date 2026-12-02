<script lang="ts">
	import { useMembers } from '$lib/members';
	import { itemHref, type RegItem } from '$lib/links';
	import type { Details } from '$lib/types';
	import Icon, { type IconName } from '../Icon.svelte';

	let { slug, d, reg }: { slug: string; d: Details; reg: Record<string, RegItem> } = $props();
	const members = useMembers();

	const initials = (name: string) =>
		name
			.split(' ')
			.map((w) => w[0])
			.join('')
			.slice(0, 2);

	const TYPE_ICON: Record<string, IconName> = {
		كود: 'code',
		تصميم: 'design',
		توثيق: 'doc',
		مرحلة: 'layers',
		مجتمع: 'chat',
		اختبار: 'target'
	};

	/** Posts and replies this member wrote in this project's community. */
	const talk = (id: string) =>
		d.threads.filter((t) => t.author === id).length +
		d.threads.reduce((n, t) => n + t.replies.filter((r) => r.author === id).length, 0);
</script>

<!--
	A member card reads top to bottom as: who → what they did HERE → what they
	learned here → what they already knew. The middle part is the point: every
	contribution is a link to the actual file, stage or thread, which is what
	their professional profile will be built from.
-->
<ul class="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
	{#each d.team as t (t.member)}
		{@const m = members()[t.member]}
		{#if m}
			{@const links = m.links.filter((l) => l.url)}
			<li class="card flex flex-col overflow-hidden">
				<div class="p-5 sm:p-6">
					<div class="flex items-center gap-4">
						<span class="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-graphite text-base font-semibold text-white">
							{initials(m.name)}
						</span>
						<div class="min-w-0">
							<h3 class="text-lg font-semibold text-ink">{m.name}</h3>
							<p class="text-sm leading-snug text-muted">{t.role}</p>
						</div>
					</div>
					<p class="mt-4 text-sm leading-relaxed text-ink/80">{m.bio}</p>
				</div>

				<dl class="grid grid-cols-3 divide-x divide-line border-y border-line bg-paper/50 text-center">
					<div class="py-3">
						<dd class="tech text-lg font-medium text-ink">{t.contrib.length}</dd>
						<dt class="text-[11px] text-muted">مساهمة</dt>
					</div>
					<div class="py-3">
						<dd class="tech text-lg font-medium text-ink">{talk(t.member)}</dd>
						<dt class="text-[11px] text-muted">مشاركة في النقاش</dt>
					</div>
					<div class="py-3">
						<dd class="tech text-lg font-medium text-ink">{t.gained.length}</dd>
						<dt class="text-[11px] text-muted">مهارة اكتسبها</dt>
					</div>
				</dl>

				<div class="flex flex-1 flex-col p-5 sm:p-6">
					<p class="label">ما قدّمه في هذا المشروع</p>
					<ul class="mt-2 -mx-2">
						{#each t.contrib as c (c.title)}
							{@const linked = c.item && reg[c.item]}
							<li>
								<svelte:element
									this={linked ? 'a' : 'div'}
									href={linked ? itemHref(slug, reg, c.item!) : undefined}
									class="group flex items-center gap-3 rounded-lg px-2 py-2 {linked ? 'hover:bg-paper' : ''}"
								>
									<span class="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-paper text-ink group-hover:bg-surface">
										<Icon name={TYPE_ICON[c.type] ?? 'doc'} size={16} />
									</span>
									<span class="min-w-0 flex-1">
										<span class="block truncate text-sm text-ink">{c.title}</span>
										<span class="block text-[11px] text-muted">{c.type}</span>
									</span>
									{#if linked}
										<Icon name="next" size={16} class="text-muted opacity-0 transition-opacity group-hover:opacity-100" />
									{/if}
								</svelte:element>
							</li>
						{/each}
					</ul>

					{#if t.gained.length}
						<p class="label mt-5">اكتسبها من هذا المشروع</p>
						<ul class="mt-2 flex flex-wrap gap-1.5">
							{#each t.gained as g (g.name)}
								<li>
									{#if g.skill && reg[g.skill]}
										<a
											href={itemHref(slug, reg, g.skill)}
											class="inline-flex items-center gap-1 rounded-full border border-sky-line bg-sky px-2.5 py-1 text-xs text-ink transition-colors hover:border-ink"
											title="افتح بطاقة المهارة"
										>
											{g.name}
											<Icon name="next" size={12} />
										</a>
									{:else}
										<span class="inline-block rounded-full border border-sky-line bg-sky px-2.5 py-1 text-xs text-ink">{g.name}</span>
									{/if}
								</li>
							{/each}
						</ul>
					{/if}

					<p class="label mt-5">خبرته</p>
					<ul class="mt-2 flex flex-wrap gap-1.5">
						{#each m.skills as s (s)}
							<li class="rounded-full bg-paper px-2.5 py-1 text-xs text-muted">{s}</li>
						{/each}
					</ul>

					{#if links.length}
						<div class="mt-auto flex gap-2 pt-5">
							{#each links as l (l.name)}
								<a class="btn-ghost btn-sm" href={l.url} target="_blank" rel="noopener">
									{l.name} <Icon name="external" size={14} />
								</a>
							{/each}
						</div>
					{/if}
				</div>
			</li>
		{/if}
	{/each}
</ul>
