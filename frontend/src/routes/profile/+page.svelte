<script lang="ts">
		import { cardHref, projectsHref } from '$lib/links';
	import { initials, session, signOut } from '$lib/session.svelte';
	import { SITE_URL } from '$source';
	import { date } from '$lib/labels';
	import Icon from '$lib/components/Icon.svelte';

	/*
		The member's profile. Its centre is the Bassma card the survey drew; under
		it, what the member did in the community (empty for a new member).
	*/
	let frame = $state<HTMLIFrameElement>();
	let h = $state(900);

	const doc = $derived(
		session.card
			? `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;500;700&display=swap" rel="stylesheet">
<style>${session.card.css}</style>
<style>html,body{margin:0;min-height:0!important;background:transparent!important;overflow:hidden}.card{margin:0}</style>
</head><body>${session.card.html}</body></html>`
			: ''
	);

	function fit() {
		const d = frame?.contentDocument;
		if (!d) return;
		const m = () => (h = Math.ceil(d.documentElement.scrollHeight));
		m();
		new ResizeObserver(m).observe(d.body);
	}
	function out() {
		signOut();
		window.location.href = `${SITE_URL}/makerlab`;
	}
</script>

<svelte:head><title>{session.user?.fullName ?? 'بروفايلي'} · مجتمع مختبر الصنّاع</title></svelte:head>

{#if session.user}
	{@const u = session.user}
	{@const name = u.fullName}
	<section class="border-b border-line bg-surface">
		<div class="mx-auto flex max-w-[var(--shell-max)] flex-wrap items-center gap-5 px-4 py-8 lg:px-8">
			<span class="grid h-20 w-20 shrink-0 place-items-center rounded-full bg-graphite text-2xl font-semibold text-white ring-4 ring-[color-mix(in_oklab,var(--color-glow)_25%,transparent)]">{initials(name)}</span>
			<div class="min-w-0 flex-1">
				<h1 class="font-display text-3xl text-ink">{name}</h1>
				<p class="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
					<span dir="ltr">{u.email}</span>
					<span>·</span>
					<span>عضو منذ {date(u.createdAt.slice(0, 10))}</span>
					{#if session.card}
						<span class="rounded-full bg-[var(--color-glow)] px-2.5 py-0.5 text-xs font-medium text-white">{session.card.arch}</span>
					{/if}
				</p>
			</div>
			<div class="flex gap-2">
				{#if session.card}<a href={cardHref()} class="btn-ghost btn-sm"><Icon name="edit" size={15} /> أعد الاستبيان</a>{/if}
				<button class="btn-ghost btn-sm" onclick={out}>تسجيل الخروج</button>
			</div>
		</div>
	</section>

	<section class="bg-paper py-10">
		<div class="mx-auto grid max-w-[var(--shell-max)] gap-8 px-4 lg:grid-cols-[minmax(0,800px)_1fr] lg:px-8">
			<div>
				<div class="mb-3 flex items-end justify-between gap-3">
					<h2 class="h-section">بطاقة البصمة</h2>
					{#if session.card}<span class="text-xs text-muted">صُمّمت {date(session.card.updatedAt.slice(0, 10))}</span>{/if}
				</div>
				{#if session.card}
					<iframe bind:this={frame} srcdoc={doc} onload={fit} title="بطاقة البصمة" style:height="{h}px" class="block w-full border-0" scrolling="no"></iframe>
				{:else if session.card === undefined}
					<div class="card grid min-h-64 place-items-center"><span class="h-6 w-6 animate-spin rounded-full border-2 border-line border-t-ink"></span></div>
				{:else}
					<div class="card relative overflow-hidden p-8 text-center sm:p-12">
						<div class="pointer-events-none absolute inset-0 grid-field opacity-60" aria-hidden="true"></div>
						<div class="relative">
							<svg viewBox="0 0 100 100" class="mx-auto h-20 w-20" aria-hidden="true">
								<polygon points="50,6 88,28 88,72 50,94 12,72 12,28" fill="none" stroke="var(--color-line)" stroke-width="2" />
								<polygon points="50,26 70,38 70,62 50,74 30,62 30,38" fill="color-mix(in oklab,var(--color-glow) 18%,transparent)" stroke="var(--color-glow)" stroke-width="2" stroke-dasharray="4 4" />
							</svg>
							<h3 class="mt-4 font-display text-2xl text-ink">لم تصمّم بطاقتك بعد</h3>
							<p class="mx-auto mt-2 max-w-[44ch] text-sm text-muted">أجب على استبيان البصمة لتُرسم بطاقتك: نقاط قوتك، سلاحك، هدفك، وطريقة تفكيرك. تظهر هنا لكل أعضاء المجتمع.</p>
							<a href={cardHref()} class="btn-primary mt-6">صمّم بطاقتي <Icon name="next" size={16} /></a>
						</div>
					</div>
				{/if}
			</div>

			<aside class="grid content-start gap-4">
				<div class="card p-5">
					<h3 class="font-semibold text-ink">مشاريعي</h3>
					<p class="mt-1 text-sm text-muted">لم تنضم لمشروع بعد.</p>
					<a href={projectsHref()} class="link mt-3 inline-block text-sm">تصفّح المشاريع</a>
				</div>
				<div class="card p-5">
					<h3 class="font-semibold text-ink">مساهماتي</h3>
					<p class="mt-1 text-sm text-muted">أسئلتك وحلولك وملفاتك المقبولة تظهر هنا.</p>
				</div>
				<div class="card p-5">
					<h3 class="font-semibold text-ink">المهارات</h3>
					<p class="mt-1 text-sm text-muted">تُضاف تلقائيًا من المشاريع التي تساهم فيها.</p>
				</div>
			</aside>
		</div>
	</section>
{/if}
