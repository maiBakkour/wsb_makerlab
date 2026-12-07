<script lang="ts">
	import { communityHref, projectsHref } from '$lib/links';
	import { SITE_URL } from '$source';
	import Wordmark from './Wordmark.svelte';
</script>

<!-- The graphite footer band of SWB AI, cut down to what this platform needs. -->
<footer class="relative mt-auto overflow-hidden bg-graphite text-white/70">
	<div class="absolute inset-x-0 top-0 h-px bg-white/15" aria-hidden="true"></div>
	<div
		class="mx-auto flex max-w-[var(--shell-max)] flex-col gap-6 px-4 py-10 sm:flex-row sm:items-center sm:justify-between lg:px-8"
	>
		<div>
			<Wordmark dark />
			<p class="mt-3 max-w-sm text-sm">
				مشاريع مفتوحة من مختبر SWB AI ومجتمعه: كل مشروع موثّق بأخطائه، وكل مشروع مسار تعلّم.
			</p>
		</div>
		<nav class="flex flex-wrap gap-x-6 gap-y-2 text-sm" aria-label="روابط التذييل">
			<a href={communityHref()} class="hover:text-white">المجتمع</a>
			<a href={projectsHref()} class="hover:text-white">المشاريع</a>
			<a href="{SITE_URL}/" class="hover:text-white" rel="noopener">SWB AI</a>
		</nav>
	</div>
</footer>
