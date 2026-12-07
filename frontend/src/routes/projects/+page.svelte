<script lang="ts">
	import { PROJECT_STATUS } from '$lib/labels';
	import { projectHref } from '$lib/links';
	import Badge from '$lib/components/Badge.svelte';
	import Icon from '$lib/components/Icon.svelte';
	import ProjectArt from '$lib/components/ProjectArt.svelte';
	import LabBadge from '$lib/components/LabBadge.svelte';

	let { data } = $props();
	const PROJECTS = $derived(data.projects);

	let query = $state('');
	let field = $state('');

	/** Filter by field (what the visitor wants to learn), not by status. */
	const fields = $derived([...new Set(PROJECTS.map((p) => p.field).filter(Boolean))]);

	const list = $derived(
		PROJECTS.filter(
			(p) =>
				(!field || p.field === field) &&
				(!query.trim() || (p.name + ' ' + p.summary).includes(query.trim()))
		)
	);

	/** The platform's chain, said once, here, instead of on every project page. */
	const chain = [
		['مشكلة', 'خطأ يظهر أثناء التنفيذ ويُوثَّق'],
		['حل مقترح', 'يقترحه الفريق أو أي زائر'],
		['مساهمة', 'تعديل أو ملف يُرفع للمشروع'],
		['مراجعة', 'المسؤول يقبل أو يرفض'],
		['إصدار جديد', 'نسخة محدّثة من الملفات'],
		['دليل مهارة', 'ما تعلّمناه يصبح درسًا']
	];
</script>

<svelte:head>
	<title>مشاريع مختبر الصنّاع · SWB AI</title>
	<meta name="description" content="مشاريع مختبر الصنّاع من SWB AI: مشاريع هندسية وروبوتية موثّقة بأخطائها، وكل مشروع مسار تعلّم." />
</svelte:head>

<section class="relative isolate overflow-hidden bg-surface pt-12 pb-10 sm:pt-20 sm:pb-14">
	<div class="pointer-events-none absolute inset-0 -z-10" aria-hidden="true">
		<div class="absolute inset-0 grid-field"></div>
		<div
			class="orb"
			style="width:36rem;height:36rem;top:-18rem;inset-inline-start:-8rem;background:radial-gradient(circle,color-mix(in oklab,var(--color-glow) 12%,transparent),transparent 66%)"
		></div>
	</div>

	<div class="mx-auto max-w-[var(--shell-max)] px-4 lg:px-8">
		<p class="text-sm font-medium text-accent">مشاريع حقيقية، أخطاء حقيقية</p>
		<h1 class="mt-3 max-w-2xl font-display text-3xl leading-tight text-ink sm:text-5xl">
			اختر مشروعًا، وتعلّم المهارة التي تحتاجها منه
		</h1>
		<p class="mt-4 max-w-xl text-base text-muted sm:text-lg">
			كل مشروع موثّق من الفكرة إلى الاختبار، مع القطع والملفات والأخطاء وحلولها، ومهارات تصل إليها مباشرة.
		</p>

		<label
			class="glow-focus mt-8 flex h-12 max-w-xl items-center gap-3 rounded-xl border border-line bg-surface px-4 transition-shadow"
		>
			<Icon name="search" class="text-muted" />
			<span class="sr-only">ابحث في المشاريع</span>
			<input
				type="search"
				bind:value={query}
				placeholder="ابحث باسم المشروع أو فكرته"
				class="h-full w-full bg-transparent text-base outline-none placeholder:text-muted/80"
			/>
		</label>
	</div>
</section>

<section class="bg-paper py-10 sm:py-14">
	<div class="mx-auto max-w-[var(--shell-max)] px-4 lg:px-8">
		<div class="flex flex-wrap items-center gap-2">
			<button class="chip" aria-pressed={field === ''} onclick={() => (field = '')}>كل المجالات</button>
			{#each fields as f (f)}
				<button class="chip" aria-pressed={field === f} onclick={() => (field = f)}>{f}</button>
			{/each}
		</div>
		<p class="mt-3 text-sm text-muted" aria-live="polite">
			<span class="tech">{list.length}</span> مشروع
		</p>

		{#if list.length}
			<ul class="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
				{#each list as p (p.id)}
					{@const st = PROJECT_STATUS[p.status]}
					<li>
						<a
							href={projectHref(p.id)}
							class="card group flex h-full flex-col overflow-hidden transition-[border-color,box-shadow] hover:border-ink/40 hover:shadow-[0_8px_30px_-12px_rgba(28,28,30,0.25)]"
						>
							<div class="relative">
								<ProjectArt project={p} class="aspect-[16/9] border-b border-line" />
								{#if p.lab}<span class="absolute top-3 start-3"><LabBadge floating /></span>{/if}
							</div>
							<div class="flex flex-1 flex-col p-5">
								<span class="self-start"><Badge label={st[0]} tone={st[1]} /></span>
								<h2 class="mt-3 text-lg leading-snug font-semibold text-ink">{p.name}</h2>
								<p class="mt-1.5 line-clamp-2 text-sm text-muted">{p.summary}</p>
								<div class="mt-auto flex items-center gap-3 pt-4 text-xs text-muted">
									<span>{p.field}</span>
									{#if !p.lab && p.owner}<span aria-hidden="true">·</span><span>بواسطة {p.owner}</span>{/if}
									{#if p.skillCount}
										<span class="ms-auto rounded-full bg-sky px-2 py-0.5 font-medium text-ink">
											<span class="tech">{p.skillCount}</span> مهارات
										</span>
									{/if}
								</div>
							</div>
						</a>
					</li>
				{/each}
			</ul>
		{:else}
			<div class="card mt-6 p-10 text-center text-muted">
				لا توجد مشاريع تطابق بحثك.
				<button class="link" onclick={() => ((query = ''), (field = ''))}>اعرض كل المشاريع</button>
			</div>
		{/if}
	</div>
</section>

<section id="how" class="relative overflow-hidden bg-graphite py-14 sm:py-20">
	<div class="pointer-events-none absolute inset-0 grid-field-dark" aria-hidden="true"></div>
	<div class="relative mx-auto max-w-[var(--shell-max)] px-4 lg:px-8">
		<h2 class="font-display text-2xl text-white sm:text-3xl">كيف يكبر المشروع هنا</h2>
		<p class="mt-3 max-w-xl text-white/60">
			كل خطأ يمرّ بالسلسلة نفسها حتى يتحوّل إلى شيء يتعلّمه غيرك.
		</p>
		<ol class="mt-10 grid gap-px overflow-hidden rounded-2xl bg-white/10 sm:grid-cols-3 lg:grid-cols-6">
			{#each chain as [t, s], i (t)}
				<li class="bg-graphite p-5">
					<span class="tech text-xs text-white/40">0{i + 1}</span>
					<p class="mt-2 font-semibold text-white">{t}</p>
					<p class="mt-1 text-sm text-white/55">{s}</p>
				</li>
			{/each}
		</ol>
	</div>
</section>
