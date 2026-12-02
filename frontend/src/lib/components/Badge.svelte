<script lang="ts">
	import type { Tone } from '$lib/labels';

	/** A status pill, same construction as SWB AI's OrderStatusBadge. */
	let { label, tone = 'muted' }: { label: string; tone?: Tone } = $props();

	const styles: Record<Tone, string> = {
		success: 'border-success/30 bg-success/10 text-success',
		warn: 'border-warn/30 bg-warn/10 text-warn',
		accent: 'border-sky-line bg-sky text-ink',
		muted: 'border-line bg-paper text-muted'
	};
</script>

<span
	class="inline-flex h-6 shrink-0 items-center gap-1.5 rounded-full border px-2.5 text-xs font-medium {styles[tone]}"
>
	<span class="h-1.5 w-1.5 rounded-full bg-current opacity-70" aria-hidden="true"></span>
	{label}
</span>
