<script lang="ts" module>
	/**
	 * The glyphs the platform uses, drawn in the SWB AI hand: 24px grid, 1.6
	 * line, round ends and joins, `currentColor`.
	 *
	 * Arrows point the reading direction of an Arabic page: `next` points left.
	 */
	const PATHS = {
		next: '<path d="M15 6l-6 6 6 6"/>',
		back: '<path d="M9 6l6 6-6 6"/>',
		down: '<path d="M6 9l6 6 6-6"/>',
		check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
		x: '<path d="M7 7l10 10M17 7L7 17"/>',
		search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4 4"/>',
		download: '<path d="M12 4v11M7.5 10.5L12 15l4.5-4.5M5 19.5h14"/>',
		external: '<path d="M14 5h5v5M19 5l-8 8M17 14v4.5a1.5 1.5 0 0 1-1.5 1.5h-10A1.5 1.5 0 0 1 4 18.5v-10A1.5 1.5 0 0 1 5.5 7H10"/>',
		chat: '<path d="M5 5.5h14a1.5 1.5 0 0 1 1.5 1.5v8.5a1.5 1.5 0 0 1-1.5 1.5H10l-4.5 3.5V17H5a1.5 1.5 0 0 1-1.5-1.5V7A1.5 1.5 0 0 1 5 5.5z"/>',
		code: '<path d="M9 8l-4 4 4 4M15 8l4 4-4 4"/>',
		design: '<path d="M4 20l4.5-1 10-10a2.1 2.1 0 0 0-3-3l-10 10L4 20z"/><path d="M14 7.5l2.5 2.5"/>',
		doc: '<path d="M7 3.5h7l4 4v12a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1v-15a1 1 0 0 1 1-1z"/><path d="M14 3.5V8h4M9 12.5h6M9 16h6"/>',
		book: '<path d="M5 5.5A1.5 1.5 0 0 1 6.5 4H19v14H6.5A1.5 1.5 0 0 0 5 19.5v-14z"/><path d="M5 19.5A1.5 1.5 0 0 0 6.5 21H19"/>',
		play: '<circle cx="12" cy="12" r="8.5"/><path d="M10.5 9l4.5 3-4.5 3V9z"/>',
		edit: '<path d="M4 20h4l10.5-10.5a2.1 2.1 0 0 0-4-4L4 16v4z"/>',
		plus: '<path d="M12 5v14M5 12h14"/>',
		bug: '<path d="M12 20a5 5 0 0 1-5-5v-3.5a5 5 0 0 1 10 0V15a5 5 0 0 1-5 5zM12 11v9M7 13H4M20 13h-3M7.5 8L5 5.5M16.5 8L19 5.5M9 6.5a3 3 0 0 1 6 0"/>',
		target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="0.8"/>',
		layers: '<path d="M12 4l8.5 4.5L12 13 3.5 8.5 12 4z"/><path d="M3.5 12.5L12 17l8.5-4.5M3.5 16.5L12 21l8.5-4.5"/>',
		users: '<circle cx="9" cy="8.5" r="3.5"/><path d="M3 19.5c.7-3.3 3.1-5 6-5s5.3 1.7 6 5M16 5.2a3.5 3.5 0 0 1 0 6.6M18 14.8c1.6.7 2.6 2.4 3 4.7"/>',
		cpu: '<rect x="6.5" y="6.5" width="11" height="11" rx="1.5"/><path d="M10 3.5v3M14 3.5v3M10 17.5v3M14 17.5v3M3.5 10h3M3.5 14h3M17.5 10h3M17.5 14h3"/>'
	} as const;

	export type IconName = keyof typeof PATHS;
</script>

<script lang="ts">
	let { name, size = 18, class: cls = '' }: { name: IconName; size?: number; class?: string } = $props();
</script>

<svg
	width={size}
	height={size}
	viewBox="0 0 24 24"
	fill="none"
	stroke="currentColor"
	stroke-width="1.6"
	stroke-linecap="round"
	stroke-linejoin="round"
	aria-hidden="true"
	class="shrink-0 {cls}"
>
	{@html PATHS[name]}
</svg>
