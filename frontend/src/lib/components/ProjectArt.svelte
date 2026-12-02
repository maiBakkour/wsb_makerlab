<script lang="ts">
	import type { Project } from '$lib/types';
	import Icon, { type IconName } from './Icon.svelte';

	let { project, class: cls = '' }: { project: Project; class?: string } = $props();

	const FIELD_ICON: Record<string, IconName> = {
		روبوتات: 'cpu',
		إلكترونيات: 'layers',
		ميكانيك: 'target',
		برمجة: 'code'
	};
</script>

<!--
	The project's picture. Real photos replace the SVG later; until then a
	project without art gets the engineering grid and its field's glyph rather
	than an empty grey box.
-->
<div class="relative overflow-hidden bg-paper {cls}" role="img" aria-label="صورة {project.name}">
	{#if project.art}
		<div class="absolute inset-0 [&>svg]:h-full [&>svg]:w-full">{@html project.art}</div>
	{:else}
		<div class="absolute inset-0 grid-field"></div>
		<div class="absolute inset-0 grid place-items-center text-accent/70">
			<Icon name={FIELD_ICON[project.field] ?? 'layers'} size={44} />
		</div>
	{/if}
</div>
