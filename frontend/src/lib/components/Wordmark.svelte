<script lang="ts">
	import SwbMark from './SwbMark.svelte';

	/** The company mark, then the section's name: this is SWB AI's Maker Lab. */
	let { dark = false }: { dark?: boolean } = $props();
</script>

<span class="inline-flex items-center gap-3 {dark ? 'text-white' : 'text-ink'}">
	<SwbMark class="h-6 w-auto" />
	<span class="h-5 w-px {dark ? 'bg-white/25' : 'bg-line'}" aria-hidden="true"></span>
	<span class="font-display text-[15px] leading-none">مختبر الصنّاع</span>
</span>
