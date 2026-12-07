<script lang="ts">
	import { page } from '$app/state';
	import { projectsHref } from '$lib/links';
</script>

<section class="bg-paper py-24">
	<div class="mx-auto max-w-xl px-4 text-center">
		<p class="tech text-sm text-muted">{page.status}</p>
		<h1 class="mt-2 font-display text-2xl text-ink">{page.error?.message ?? 'حدث خطأ'}</h1>
		<a class="btn-primary mt-6" href={projectsHref()}>العودة إلى المشاريع</a>
	</div>
</section>
