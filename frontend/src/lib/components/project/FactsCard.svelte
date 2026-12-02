<script lang="ts">
	import type { Details, Project } from '$lib/types';

	/** The project's identity card: every fact once, in one grid with no empty cells. */
	let { p, d }: { p: Project; d: Details } = $props();

	const facts = $derived(
		[
			['المجال', p.field],
			['المدة', d.info.duration],
			['الأدوات', d.info.tools.join('، ')],
			['مفتوح المصدر', d.info.open ? 'نعم' : 'لا'],
			['الترخيص', d.info.license],
			['الجمهور', d.info.audience],
			['اللغات', d.info.langs],
			['المصدر', p.lab ? 'مختبر SWB AI' : `مشروع مجتمعي${p.owner ? ` · ${p.owner}` : ''}`]
		].filter((f): f is [string, string] => !!f[1])
	);

	/** The last fact stretches to close its row. */
	const lastSpan = $derived(
		['', 'sm:col-span-4', 'sm:col-span-3', 'sm:col-span-2'][facts.length % 4] +
			(facts.length % 2 ? ' col-span-2' : '')
	);
</script>

<dl class="card grid grid-cols-2 gap-px overflow-hidden bg-line sm:grid-cols-4">
	{#each facts as [k, v], i (k)}
		<div class="bg-surface px-4 py-3.5 {i === facts.length - 1 ? lastSpan : ''}">
			<dt class="label">{k}</dt>
			<dd class="mt-1 text-sm text-ink">{v}</dd>
		</div>
	{/each}
</dl>
