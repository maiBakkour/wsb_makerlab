<script lang="ts">
	import SwbMark from './SwbMark.svelte';

	/**
	 * Tells a project built in the SWB AI lab apart from one the community
	 * published. The company mark, never a colour of its own: the brand is the
	 * mark. `floating` is the version laid over a card's picture.
	 */
	let { floating = false }: { floating?: boolean } = $props();
</script>

<span
	class="inline-flex h-6 shrink-0 items-center gap-1.5 rounded-full px-2.5 text-[11px] font-medium text-ink
	       {floating ? 'bg-white/95 shadow-sm ring-1 ring-black/5 backdrop-blur' : 'border border-line bg-surface'}"
	title="مشروع من مختبر SWB AI"
>
	<SwbMark class="h-2.5 w-auto" />
	<span>مختبر SWB</span>
</span>
