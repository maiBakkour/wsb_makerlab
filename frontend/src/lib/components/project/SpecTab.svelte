<script lang="ts">
	import type { Details, Project } from '$lib/types';
	import Icon from '../Icon.svelte';
	import FactsCard from './FactsCard.svelte';

	let { p, d }: { p: Project; d: Details } = $props();
	const s = $derived(d.spec);
</script>

<div class="space-y-12">
	<section class="grid gap-6 lg:grid-cols-[1fr_1.4fr] lg:items-start">
		<div>
			<p class="label">ملخص بسيط</p>
			<p class="mt-2 text-lg leading-relaxed text-ink">{s.summary}</p>
		</div>
		<FactsCard {p} {d} />
	</section>

	<!-- Architecture: a chain of boxes, reading right to left like the page. -->
	<section>
		<h2 class="h-section">البنية العامة</h2>
		<ol class="mt-5 flex flex-col items-stretch gap-2 md:flex-row md:items-center">
			{#each s.arch as n, i (n.t)}
				{#if i}
					<li aria-hidden="true" class="grid place-items-center text-muted md:px-1">
						<Icon name="next" size={18} class="rotate-[-90deg] md:rotate-0" />
					</li>
				{/if}
				<li class="card flex-1 px-4 py-3.5 text-center">
					<p class="text-sm font-semibold text-ink">{n.t}</p>
					<p class="mt-0.5 text-xs text-muted">{n.s}</p>
				</li>
			{/each}
		</ol>
	</section>

	<section>
		<h2 class="h-section">طريقة العمل</h2>
		<ol class="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
			{#each s.steps as step, i (step.t)}
				<li class="card p-5">
					<span class="tech grid h-7 w-7 place-items-center rounded-full bg-ink text-xs text-white">{i + 1}</span>
					<p class="mt-3 font-semibold text-ink">{step.t}</p>
					<p class="mt-1 text-sm leading-relaxed text-muted">{step.d}</p>
				</li>
			{/each}
		</ol>
	</section>

	<section class="grid gap-8 lg:grid-cols-[1.3fr_1fr]">
		<div>
			<h2 class="h-section">الوصف التقني</h2>
			<p class="card mt-5 p-5 text-sm leading-loose text-ink sm:p-6">{s.tech}</p>
		</div>
		<div>
			<h2 class="h-section">المواصفات</h2>
			<dl class="card mt-5 divide-y divide-line">
				{#each s.table as [k, v] (k)}
					<div class="flex items-center justify-between gap-4 px-5 py-2.5 text-sm">
						<dt class="text-muted">{k}</dt>
						<dd class="tech text-ink">{v}</dd>
					</div>
				{/each}
			</dl>
		</div>
	</section>

	<section>
		<h2 class="h-section">مشاريع مشابهة</h2>
		<ul class="mt-5 grid gap-4 md:grid-cols-2">
			{#each s.similar as x (x.name)}
				<li class="card flex flex-col p-5 sm:p-6">
					<div class="flex items-baseline justify-between gap-3">
						<p class="font-semibold text-ink">{x.name}</p>
						<span class="text-xs text-muted">{x.field}</span>
					</div>
					<p class="mt-2 text-sm leading-relaxed text-muted">{x.why}</p>
					<div class="mt-auto flex items-center justify-between gap-3 pt-4 text-sm">
						<span class="rounded-full bg-sky px-3 py-1 text-ink">المهارة المشتركة: {x.skill}</span>
						<a class="link inline-flex items-center gap-1" href={x.url} target="_blank" rel="noopener">
							زيارة <Icon name="external" size={14} />
						</a>
					</div>
				</li>
			{/each}
		</ul>
	</section>
</div>
