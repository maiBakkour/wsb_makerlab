<script lang="ts">
	import { page } from '$app/state';
	import { afterNavigate } from '$app/navigation';
	import { tick } from 'svelte';
	import { SITE_URL } from '$source';
	import { PROJECT_STATUS, SKILL_CAT, SKILL_LEVEL, THREAD_TYPE, date } from '$lib/labels';
	import { cardHref, profileHref, projectHref, projectsHref, query, tabHref } from '$lib/links';
	import { session } from '$lib/session.svelte';
	import Badge from '$lib/components/Badge.svelte';
	import Icon from '$lib/components/Icon.svelte';
	import LabBadge from '$lib/components/LabBadge.svelte';
	import ProjectArt from '$lib/components/ProjectArt.svelte';
	import type { Member } from '$lib/types';

	/*
		The community hub: the big community, with the projects as its main door.
		One page, five parts, each answering "what can I do here":
		  المشاريع   build or learn from a real project     (live)
		  النقاشات   ask, answer, help                      (live, from the projects)
		  الصنّاع    the people, and what they made         (live, from the teams)
		  المهارات   learn one skill from where it is used  (live, from the projects)
		  التحديات   build against the clock                (coming)
	*/
	let { data } = $props();

	const members = $derived<Record<string, Member>>(Object.assign({}, ...data.full.map((f) => f.members)));

	const threads = $derived(
		data.full
			.flatMap((f) => f.details!.threads.map((t) => ({ ...t, project: f.project })))
			.sort((a, b) => b.date.localeCompare(a.date))
	);

	const makers = $derived(
		Object.entries(members).map(([key, m]) => {
			const teams = data.full.filter((f) => f.details!.team.some((t) => t.member === key));
			const contribs = teams.reduce((n, f) => n + (f.details!.team.find((t) => t.member === key)?.contrib.length ?? 0), 0);
			return { key, m, teams, contribs };
		})
	);

	const skills = $derived(
		data.full.flatMap((f) => f.details!.skills.map((s) => ({ ...s, project: f.project })))
	);

	const featured = $derived(
		[...data.projects].sort((a, b) => (b.skillCount ?? 0) - (a.skillCount ?? 0)).slice(0, 3)
	);

	const stats = $derived([
		{ n: data.projects.length, label: 'مشروع' },
		{ n: makers.length, label: 'صانع' },
		{ n: threads.length, label: 'نقاش' },
		{ n: skills.length, label: 'مهارة تتعلّمها' }
	]);

	const nameOf = (k: string) => members[k]?.name ?? k;
	const initials = (n: string) => n.split(' ').map((w) => w[0]).join('').slice(0, 2);

	// ?s=talk / makers / challenges: open at that part.
	afterNavigate(async () => {
		await tick();
		const s = query(page.url).get('s');
		const el = s ? document.getElementById(s) : null;
		if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
		else window.scrollTo({ top: 0 });
	});
</script>

<svelte:head><title>مجتمع مختبر الصنّاع · SWB AI</title></svelte:head>

<!-- Hero -->
<section class="relative isolate overflow-hidden bg-surface pt-10 pb-10 sm:pt-14">
	<div class="pointer-events-none absolute inset-0 -z-10" aria-hidden="true">
		<div class="absolute inset-0 grid-field"></div>
		<div class="orb" style="width:34rem;height:34rem;top:-16rem;inset-inline-end:-8rem;background:radial-gradient(circle,color-mix(in oklab,var(--color-glow) 12%,transparent),transparent 66%)"></div>
	</div>
	<div class="mx-auto max-w-[var(--shell-max)] px-4 lg:px-8">
		<h1 class="max-w-[20ch] font-display text-3xl leading-tight text-ink sm:text-5xl">صنّاع يبنون معًا، ويتعلّمون من أخطاء بعضهم</h1>
		<p class="mt-4 max-w-[60ch] text-muted sm:text-lg">
			مجتمع مختبر الصنّاع: مشاريع حقيقية موثّقة بأخطائها، نقاشات تحلّ المشاكل، ومهارات تتعلّمها من المكان الذي استُعملت فيه.
		</p>
		<dl class="mt-8 grid max-w-2xl grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-4">
			{#each stats as s (s.label)}
				<div class="bg-surface px-4 py-3">
					<dd class="tech text-2xl font-medium text-ink">{s.n}</dd>
					<dt class="text-xs text-muted">{s.label}</dt>
				</div>
			{/each}
		</dl>
	</div>
</section>


<!-- First step for every member: the Bassma card. -->
<section class="bg-surface pb-8">
	<div class="mx-auto max-w-[var(--shell-max)] px-4 lg:px-8">
		{#if session.card === null}
			<div class="relative isolate flex flex-wrap items-center gap-6 overflow-hidden rounded-2xl bg-graphite p-6 text-white sm:p-8">
				<div class="orb -z-10" aria-hidden="true" style="width:28rem;height:28rem;top:-14rem;inset-inline-end:-6rem;background:radial-gradient(circle,color-mix(in oklab,var(--color-glow) 45%,transparent),transparent 66%)"></div>
				<svg viewBox="0 0 100 100" class="h-16 w-16 shrink-0" aria-hidden="true">
					<polygon points="50,6 88,28 88,72 50,94 12,72 12,28" fill="none" stroke="rgba(255,255,255,.25)" stroke-width="2" />
					<polygon points="50,20 80,40 72,68 50,80 24,64 30,34" fill="rgba(11,95,255,.45)" stroke="#6b9dff" stroke-width="2" />
				</svg>
				<div class="min-w-0 flex-1">
					<p class="text-xs font-medium text-white/60">خطوتك الأولى، {session.user?.fullName}</p>
					<h2 class="mt-1 font-display text-2xl">صمّم بطاقة بصمتك</h2>
					<p class="mt-1 max-w-[60ch] text-sm text-white/70">استبيان قصير يرسم بطاقتك: نقاط قوتك، سلاحك، هدفك وطريقة تفكيرك. تظهر على بروفايلك ليعرفك بها الصنّاع والفرق.</p>
				</div>
				<a href={cardHref()} class="btn-primary !bg-white !text-graphite hover:!bg-white/90">ابدأ الاستبيان <Icon name="next" size={16} /></a>
			</div>
		{:else if session.card}
			<a href={profileHref()} class="card flex flex-wrap items-center gap-4 p-4 transition-colors hover:border-ink">
				<span class="grid h-10 w-10 place-items-center rounded-full bg-[var(--color-glow)] text-white"><Icon name="check" size={18} /></span>
				<span class="min-w-0 flex-1">
					<span class="block font-medium text-ink">بطاقتك على بروفايلك</span>
					<span class="block text-sm text-muted">لقبك: {session.card.arch}</span>
				</span>
				<span class="link text-sm">اعرض بروفايلي</span>
			</a>
		{/if}
	</div>
</section>

<!-- The main door: projects -->
<section class="bg-paper py-12 sm:py-14">
	<div class="mx-auto max-w-[var(--shell-max)] px-4 lg:px-8">
		<div class="flex flex-wrap items-end justify-between gap-4">
			<div>
				<p class="text-sm font-medium text-accent">قلب المجتمع</p>
				<h2 class="mt-1 font-display text-2xl text-ink sm:text-3xl">المشاريع</h2>
				<p class="mt-2 max-w-[56ch] text-sm text-muted">كل مشروع موثّق من الفكرة إلى الاختبار، بملفاته وأخطائه، وكل مشروع مسار تعلّم.</p>
			</div>
			<a href={projectsHref()} class="btn-primary">كل المشاريع <span class="tech opacity-70">{data.projects.length}</span></a>
		</div>

		<ul class="mt-7 grid gap-5 md:grid-cols-3">
			{#each featured as p (p.id)}
				{@const st = PROJECT_STATUS[p.status]}
				<li>
					<a href={projectHref(p.id)} class="card group flex h-full flex-col overflow-hidden transition-[border-color,box-shadow] hover:border-ink/40 hover:shadow-[0_8px_30px_-12px_rgba(28,28,30,0.25)]">
						<div class="relative">
							<ProjectArt project={p} class="aspect-[16/9] border-b border-line" />
							{#if p.lab}<span class="absolute top-3 start-3"><LabBadge floating /></span>{/if}
						</div>
						<div class="flex flex-1 flex-col p-5">
							<span class="self-start"><Badge label={st[0]} tone={st[1]} /></span>
							<h3 class="mt-3 font-semibold text-ink">{p.name}</h3>
							<p class="mt-1 line-clamp-2 text-sm text-muted">{p.summary}</p>
						</div>
					</a>
				</li>
			{/each}
		</ul>
	</div>
</section>

<!-- Talk + makers -->
<section class="bg-surface py-12 sm:py-14">
	<div class="mx-auto grid max-w-[var(--shell-max)] gap-10 px-4 lg:grid-cols-[1.4fr_1fr] lg:px-8">
		<div id="talk" class="scroll-mt-32">
			<h2 class="font-display text-2xl text-ink">النقاشات</h2>
			<p class="mt-1 text-sm text-muted">آخر الأسئلة والحلول من كل المشاريع.</p>
			<ul class="card mt-5 divide-y divide-line overflow-hidden">
				{#each threads as t (t.project.id + t.id)}
					<li>
						<a href={tabHref(t.project.id, 'community', { focus: t.id })} class="flex items-start gap-3 px-4 py-3 transition-colors hover:bg-paper">
							<Icon name="chat" size={18} class="mt-0.5 text-muted" />
							<span class="min-w-0 flex-1">
								<span class="block truncate text-[15px] font-medium text-ink">{t.title}</span>
								<span class="block truncate text-xs text-muted">
									{THREAD_TYPE[t.type]} · {nameOf(t.author)} · {t.project.name}
								</span>
							</span>
							<span class="shrink-0 text-xs text-muted">{t.replies.length ? `${t.replies.length} رد` : 'بلا رد'}</span>
						</a>
					</li>
				{/each}
			</ul>
		</div>

		<div id="makers" class="scroll-mt-32">
			<h2 class="font-display text-2xl text-ink">الصنّاع</h2>
			<p class="mt-1 text-sm text-muted">ملف كل صانع مبني على ما قدّمه فعلًا.</p>
			<ul class="mt-5 space-y-3">
				{#each makers as mk (mk.key)}
					<li class="card p-4">
						<div class="flex items-center gap-3">
							<span class="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-graphite text-sm font-semibold text-white">{initials(mk.m.name)}</span>
							<div class="min-w-0 flex-1">
								<p class="font-semibold text-ink">{mk.m.name}</p>
								<p class="truncate text-xs text-muted">{mk.m.skills.join(' · ')}</p>
							</div>
							<span class="text-center text-xs text-muted"><span class="tech block text-base text-ink">{mk.contribs}</span>مساهمة</span>
						</div>
						{#each mk.teams as f (f.project.id)}
							<a href={tabHref(f.project.id, 'team')} class="mt-3 flex items-center gap-2 rounded-lg bg-paper px-3 py-2 text-xs text-ink hover:bg-sky">
								<Icon name="layers" size={14} class="text-muted" /> {f.project.name}
							</a>
						{/each}
					</li>
				{/each}
			</ul>
		</div>
	</div>
</section>

<!-- Skills -->
<section class="bg-paper py-12 sm:py-14">
	<div class="mx-auto max-w-[var(--shell-max)] px-4 lg:px-8">
		<h2 class="font-display text-2xl text-ink">تعلّم مهارة واحدة</h2>
		<p class="mt-1 text-sm text-muted">كل مهارة تفتحك على الجزء من المشروع الذي استُعملت فيه، بدون قراءة المشروع كله.</p>
		<ul class="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
			{#each skills as s (s.project.id + s.id)}
				<li>
					<a href={tabHref(s.project.id, 'files', { focus: s.id })} class="card flex h-full flex-col p-4 transition-colors hover:border-ink/40">
						<span class="self-start rounded-full bg-sky px-2 py-0.5 text-[11px] text-ink">{SKILL_CAT[s.cat]} · {SKILL_LEVEL[s.level][0]}</span>
						<span class="mt-2 font-semibold text-ink">{s.name}</span>
						<span class="mt-1 line-clamp-2 text-xs text-muted">{s.learn}</span>
						<span class="mt-auto pt-3 text-[11px] text-muted">من {s.project.name}</span>
					</a>
				</li>
			{/each}
		</ul>
	</div>
</section>

<!-- Challenges (coming) + parts -->
<section class="bg-surface py-12 sm:py-14">
	<div class="mx-auto grid max-w-[var(--shell-max)] gap-5 px-4 lg:grid-cols-2 lg:px-8">
		<div id="challenges" class="card scroll-mt-32 p-6">
			<div class="flex items-center justify-between gap-3">
				<h2 class="font-display text-2xl text-ink">التحديات والهاكاثونات</h2>
				<span class="rounded-full border border-line px-2.5 py-0.5 text-xs text-muted">قريباً</span>
			</div>
			<p class="mt-2 text-sm text-muted">اصنع في وقت محدد، واربح جوائز، وتعرّف على صنّاع المنطقة.</p>
			<div class="mt-5 rounded-xl border border-dashed border-line p-4">
				<p class="text-xs text-muted">مثال على شكل التحدي</p>
				<p class="mt-1 font-semibold text-ink">أسرع روبوت تتبّع خط بأقل من 25 دولارًا</p>
				<p class="mt-1 text-sm text-muted">ابدأ من مشروع LineRun، حسّنه، ووثّق ما غيّرته. أسرع لفة موثّقة تفوز.</p>
				<a href={projectHref('linerun')} class="link mt-3 inline-block text-sm">نقطة البداية: LineRun</a>
			</div>
		</div>
		<div class="card p-6">
			<h2 class="font-display text-2xl text-ink">من الفكرة إلى العتاد</h2>
			<p class="mt-2 text-sm text-muted">كل قطعة في مشاريع المجتمع متوفرة من خدمات SWB AI.</p>
			<ul class="mt-5 space-y-2">
				{#each [{ href: '/shop/electronics', label: 'متجر الإلكترونيات', icon: 'cpu' }, { href: '/3d', label: 'الطباعة ثلاثية الأبعاد', icon: 'design' }, { href: '/shop', label: 'تصنيع اللوحات PCB', icon: 'layers' }] as l (l.label)}
					<li>
						<a href="{SITE_URL}{l.href}" class="flex items-center gap-3 rounded-lg border border-line px-4 py-3 text-sm text-ink transition-colors hover:border-ink">
							<Icon name={l.icon as 'cpu'} size={18} class="text-muted" />
							<span class="flex-1">{l.label}</span>
							<Icon name="external" size={15} class="text-muted" />
						</a>
					</li>
				{/each}
			</ul>
		</div>
	</div>
</section>
