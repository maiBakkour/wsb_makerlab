<script lang="ts">
	import { page } from '$app/state';
	import { openContribute } from '$lib/contribute.svelte';
	import { useMembers } from '$lib/members';
	import { assetUrl } from '$source';
	import { DOC_FILTERS, SKILL_CAT, SKILL_LEVEL, type DocFilter } from '$lib/labels';
	import { itemHref, query, type RegItem } from '$lib/links';
	import type { Details, FileKind } from '$lib/types';
	import Icon, { type IconName } from '../Icon.svelte';

	/**
	 * Files, references and skills in ONE list, one row each, no gaps between
	 * them, filterable by type. A row shows name, format and whether it is
	 * complete; its arrow opens what is inside. Downloads sit on the row itself,
	 * and the whole project comes as one archive from the button above.
	 */
	let { slug, d, reg }: { slug: string; d: Details; reg: Record<string, RegItem> } = $props();

	type Row = {
		id: string;
		type: DocFilter;
		icon: IconName;
		/** the icon's colour: a file-format marker, like a file manager's, not a brand colour */
		tint: string;
		title: string;
		/** a short type hint under the name on phones */
		kind: string;
		updated: string;
		by: string;
		/** the stage this row belongs to, like Drive's "location" */
		stage?: string;
		url?: string;
		download: boolean;
	};

	/** Format → glyph and colour, so a PDF reads as a PDF at a glance. */
	const FORMAT: Record<string, [IconName, string]> = {
		PDF: ['doc', 'text-[#d93025]'],
		DOCX: ['doc', 'text-[#1a73e8]'],
		INO: ['code', 'text-[#e37400]'],
		STL: ['design', 'text-[#00897b]'],
		F3D: ['design', 'text-[#00897b]'],
		ZIP: ['cpu', 'text-[#188038]']
	};
	const KIND_ICON: Record<FileKind, IconName> = { code: 'code', cad: 'design', pcb: 'cpu', doc: 'doc' };
	const firstStage = (ids: string[]) => ids.find((u) => u.startsWith('stage-'));

	const rows = $derived<Row[]>([
		...d.files.map((f) => ({
			id: f.id,
			type: f.kind,
			icon: FORMAT[f.format]?.[0] ?? KIND_ICON[f.kind],
			tint: FORMAT[f.format]?.[1] ?? 'text-ink',
			title: f.title,
			kind: `${f.format} · ${f.size}`,
			updated: f.updated,
			by: f.by,
			stage: f.stage,
			url: assetUrl(f.url),
			download: true
		})),
		...d.refs.map((r) => {
			const sk = d.skills.find((s) => s.id === r.skill);
			return {
				id: r.id,
				type: 'ref' as const,
				icon: 'book' as const,
				tint: 'text-accent',
				title: r.title,
				kind: 'مرجع',
				updated: r.updated,
				by: r.by,
				stage: sk ? firstStage(sk.uses) : undefined,
				url: r.url,
				download: false
			};
		}),
		...d.skills.map((s) => ({
			id: s.id,
			type: 'skill' as const,
			icon: 'play' as const,
			tint: 'text-ink',
			title: s.name,
			kind: `مهارة ${SKILL_CAT[s.cat]} · ${SKILL_LEVEL[s.level][0]}`,
			updated: s.updated,
			by: s.by,
			stage: firstStage(s.uses),
			url: s.lesson?.url,
			download: false
		}))
	]);

	/** "27 أيلول", with the year only when it is not this year, as Drive does. */
	const short = (iso: string) => {
		const dt = new Date(iso + 'T00:00:00');
		const sameYear = dt.getFullYear() === new Date().getFullYear();
		return dt.toLocaleDateString('ar-SY-u-nu-latn', sameYear ? { day: 'numeric', month: 'long' } : { day: 'numeric', month: 'long', year: 'numeric' });
	};
	const members = useMembers();
	const who = (id: string) => members()[id]?.name ?? id;
	const first = (id: string) => who(id).split(' ')[0];

	/** One grid for the header and every row, so the columns line up like a table. */
	const GRID = 'grid grid-cols-[minmax(0,1fr)_2rem] md:grid-cols-[minmax(0,1fr)_10rem_9rem_minmax(0,13rem)_2rem_2rem] items-center gap-x-3';

	/* Filter: from `?t=` (the hero's "start learning" lands on skills), then the chips. */
	let picked = $state<DocFilter | '' | null>(null);
	const urlType = $derived(query(page.url).get('t') as DocFilter | null);
	const focus = $derived(query(page.url).get('focus'));
	const filter = $derived<DocFilter | ''>(focus ? '' : (picked ?? urlType ?? ''));
	const shown = $derived(rows.filter((r) => !filter || r.type === filter));
	const counts = $derived(
		Object.fromEntries(DOC_FILTERS.map((f) => [f.key, rows.filter((r) => r.type === f.key).length]))
	);

	/* Open rows. A deep link opens its own row. */
	let open = $state<Record<string, boolean>>({});
	$effect(() => {
		if (focus && rows.some((r) => r.id === focus)) open[focus] = true;
	});

	const fileOf = (id: string) => d.files.find((f) => f.id === id);
	const refOf = (id: string) => d.refs.find((f) => f.id === id);
	const skillOf = (id: string) => d.skills.find((f) => f.id === id);
</script>

<div class="flex flex-col gap-3 md:flex-row md:items-center">
	<div class="no-bar -mx-4 flex min-w-0 flex-1 gap-2 overflow-x-auto px-4 lg:mx-0 lg:px-0">
		<button class="chip" aria-pressed={filter === ''} onclick={() => (picked = '')}>
			الكل <span class="tech text-[11px] opacity-60">{rows.length}</span>
		</button>
		{#each DOC_FILTERS as f (f.key)}
			{#if counts[f.key]}
				<button class="chip" aria-pressed={filter === f.key} onclick={() => (picked = f.key)}>
					{f.label} <span class="tech text-[11px] opacity-60">{counts[f.key]}</span>
				</button>
			{/if}
		{/each}
	</div>

	{#if d.bundle.url}
		<a class="btn-primary" href={assetUrl(d.bundle.url)} download>
			<Icon name="download" size={16} /> تحميل كل الملفات
			<span class="tech text-xs opacity-60">ZIP{d.bundle.size ? ` · ${d.bundle.size}` : ''}</span>
		</a>
	{:else}
		<span class="btn-ghost cursor-not-allowed text-muted hover:border-line hover:text-muted" title="يُجهَّز الملف المضغوط بعد رفع الملفات" aria-disabled="true">
			<Icon name="download" size={16} /> تحميل كل الملفات
			<span class="tech text-xs">ZIP</span>
		</span>
	{/if}
</div>


<div class="card mt-5 overflow-hidden">
	<div class="{GRID} hidden h-10 border-b border-line px-4 text-[13px] font-medium text-ink md:grid">
		<span class="ps-7.5">الاسم</span>
		<span>آخر تعديل</span>
		<span>بواسطة</span>
		<span>المرحلة</span>
		<span></span><span></span>
	</div>

	<ul>
	{#each shown as r (r.id)}
		{@const isOpen = !!open[r.id]}
		<li id={r.id} class="scroll-mt-40 border-b border-line last:border-b-0 {isOpen ? 'bg-paper/60' : ''}">
			<div class="{GRID} group h-11 px-4 transition-colors hover:bg-paper">
				<button
					class="flex min-w-0 items-center gap-3 text-start"
					aria-expanded={isOpen}
					aria-controls="{r.id}-body"
					onclick={() => (open[r.id] = !isOpen)}
				>
					<Icon name={r.icon} size={18} class={r.tint} />
					<span class="min-w-0 flex-1 truncate text-[15px] font-medium text-ink">{r.title}</span>
					<span class="tech shrink-0 text-[11px] text-muted md:hidden">{r.updated.slice(8)}/{r.updated.slice(5, 7)}</span>
				</button>

				<span class="hidden truncate text-[13px] text-muted md:block">عدّله · {short(r.updated)}</span>
				<span class="hidden min-w-0 items-center gap-2 md:flex">
					<span class="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-graphite text-[10px] font-semibold text-white">{who(r.by)[0]}</span>
					<span class="truncate text-[13px] text-ink">{first(r.by)}</span>
				</span>
				<span class="hidden min-w-0 items-center gap-2 md:flex">
					{#if r.stage && reg[r.stage]}
						<Icon name="layers" size={16} class="text-muted" />
						<span class="truncate text-[13px] text-ink">{reg[r.stage].label}</span>
					{:else}
						<span class="text-[13px] text-muted">—</span>
					{/if}
				</span>

				{#if !r.download}
					<span class="hidden md:block" aria-hidden="true"></span>
				{:else if r.url}
					<a class="hidden h-8 w-8 place-items-center rounded-full md:grid text-muted hover:bg-line/70 hover:text-ink" href={r.url} download aria-label="تحميل {r.title}" title="تحميل">
						<Icon name="download" size={18} />
					</a>
				{:else}
					<span class="hidden h-8 w-8 cursor-not-allowed place-items-center rounded-full md:grid text-muted/35" title="لم يُرفع الملف بعد" aria-label="لم يُرفع الملف بعد">
						<Icon name="download" size={18} />
					</span>
				{/if}

				<button
					class="grid h-8 w-8 place-items-center rounded-full text-muted hover:bg-line/70 hover:text-ink"
					aria-expanded={isOpen}
					aria-controls="{r.id}-body"
					aria-label={isOpen ? 'إخفاء التفاصيل' : 'عرض التفاصيل'}
					onclick={() => (open[r.id] = !isOpen)}
				>
					<Icon name="down" size={18} class="transition-transform {isOpen ? 'rotate-180' : ''}" />
				</button>
			</div>

			{#if isOpen}
				<div id="{r.id}-body" class="px-4 pt-1 pb-4 ps-12 sm:pe-6">
					<div class="mb-3 flex items-center gap-3 text-xs text-muted">
						<span>{r.kind} · {first(r.by)}</span>
						{#if r.download}
							{#if r.url}
								<a class="link md:hidden" href={r.url} download>تحميل</a>
							{:else}
								<span class="md:hidden">· لم يُرفع بعد</span>
							{/if}
						{/if}
					</div>
					{#if r.type === 'skill'}
						{@const s = skillOf(r.id)!}
						<p class="text-sm leading-relaxed text-ink">{s.learn}</p>
						{#if s.lesson}
							<svelte:element
								this={s.lesson.url ? 'a' : 'div'}
								href={s.lesson.url || undefined}
								target={s.lesson.url ? '_blank' : undefined}
								rel={s.lesson.url ? 'noopener' : undefined}
								class="mt-3 flex max-w-md items-center gap-3 rounded-xl border border-line bg-surface p-3 {s.lesson.url ? 'hover:border-ink' : ''}"
							>
								<Icon name="play" size={20} class={s.lesson.url ? 'text-ink' : 'text-muted'} />
								<span class="flex-1 text-sm font-medium text-ink">{s.lesson.title}</span>
								<span class="text-xs text-muted"><span class="tech">{s.lesson.min}</span> د</span>
							</svelte:element>
						{/if}
						{#if s.pre?.length}<p class="mt-3 text-xs text-muted">تحتاج قبلها: {s.pre.join('، ')}</p>{/if}
						<p class="label mt-4">تجدها في هذا المشروع</p>
						<ul class="mt-2 flex flex-wrap gap-1.5">
							{#each s.uses.filter((u) => reg[u]) as u (u)}
								<li>
									<a href={itemHref(slug, reg, u)} class="inline-flex items-center gap-1 rounded-md bg-surface px-2 py-1 text-xs text-ink ring-1 ring-line transition-colors hover:bg-ink hover:text-white">
										<span class="opacity-60">{reg[u].kind}</span> {reg[u].label}
									</a>
								</li>
							{/each}
						</ul>
					{:else if r.type === 'ref'}
						{@const x = refOf(r.id)!}
						<p class="text-sm leading-relaxed text-ink">{x.desc}</p>
						<div class="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm">
							{#if x.url}<a class="link" href={x.url} target="_blank" rel="noopener">فتح المرجع</a>{/if}
							{#if x.skill && reg[x.skill]}<a class="link" href={itemHref(slug, reg, x.skill)}>يشرح: {reg[x.skill].label}</a>{/if}
						</div>
					{:else}
						{@const f = fileOf(r.id)!}
						<p class="text-sm leading-relaxed text-ink">{f.desc}</p>
						{#if f.contents?.length}
							<p class="label mt-4">ماذا يحتوي</p>
							<ul class="mt-2 space-y-1.5">
								{#each f.contents as c (c)}
									<li class="flex gap-2 text-sm text-ink">
										<span class="mt-2 h-1 w-1 shrink-0 rounded-full bg-muted"></span>{c}
									</li>
								{/each}
							</ul>
						{/if}
						<div class="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
							{#if f.stage && reg[f.stage]}
								<span class="text-muted">من مرحلة <a class="link" href={itemHref(slug, reg, f.stage)}>{reg[f.stage].label}</a></span>
							{/if}
							<button class="ms-auto inline-flex items-center gap-1.5 text-muted hover:text-ink" onclick={() => openContribute('edit', f.id)}>
								<Icon name="edit" size={15} /> اقترح تعديلًا
							</button>
						</div>
					{/if}
				</div>
			{/if}
		</li>
	{/each}
</ul>
</div>
