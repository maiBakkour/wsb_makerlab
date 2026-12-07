<script lang="ts">
	import { goto } from '$app/navigation';
	import { communityHref, profileHref } from '$lib/links';
	import { saveCard, session } from '$lib/session.svelte';
	import Icon from '$lib/components/Icon.svelte';

	/*
		The Bassma survey, as its own page inside the community. It is the latest
		version of the survey, unchanged except for one thing: when it finishes it
		hands the card to this page, which saves it on the member's profile.
	*/
	const src = __PREVIEW__ ? 'survey.html' : '/survey.html';
	let frame = $state<HTMLIFrameElement>();
	let phase = $state<'idle' | 'saving' | 'done' | 'failed'>('idle');
	let failure = $state('');
	let last: Parameters<typeof saveCard>[0] | null = null;

	async function save() {
		if (!last) return;
		phase = 'saving';
		try {
			await saveCard(last);
			phase = 'done';
		} catch (e) {
			failure = e instanceof Error ? e.message : 'تعذّر الحفظ';
			phase = 'failed';
		}
	}

	function onmessage(e: MessageEvent) {
		if (e.source !== frame?.contentWindow || e.data?.type !== 'bassma-card') return;
		const d = e.data;
		last = { arch: String(d.arch), answers: d.answers ?? {}, html: String(d.html), css: String(d.css) };
		save();
	}
</script>

<svelte:window {onmessage} />
<svelte:head><title>صمّم بطاقة بصمتك · مجتمع مختبر الصنّاع</title></svelte:head>

<div class="border-b border-line bg-surface">
	<div class="mx-auto flex max-w-[var(--shell-max)] flex-wrap items-center gap-3 px-4 py-3 lg:px-8">
		<a href={communityHref()} class="text-sm text-muted hover:text-ink">المجتمع</a>
		<span class="text-muted">/</span>
		<span class="text-sm font-medium text-ink">بطاقة البصمة</span>
		<span class="ms-auto text-xs text-muted">
			{session.card ? 'عندك بطاقة. إذا أعدت الاستبيان تُستبدل بالجديدة.' : 'عند آخر سؤال تُحفظ بطاقتك على بروفايلك تلقائيًا'}
		</span>
	</div>
</div>

<div class="relative bg-[#f2f3f5]">
	<iframe bind:this={frame} {src} title="استبيان بطاقة البصمة" class="block h-[calc(100dvh-var(--header-h)-6rem)] min-h-[620px] w-full border-0"></iframe>

	{#if phase !== 'idle'}
		<div class="absolute inset-0 grid place-items-center bg-graphite/55 p-4 backdrop-blur-sm">
			<div class="card w-full max-w-md p-7 text-center shadow-2xl" aria-live="polite">
				{#if phase === 'saving'}
					<span class="mx-auto block h-10 w-10 animate-spin rounded-full border-2 border-line border-t-ink"></span>
					<h2 class="mt-4 font-display text-2xl text-ink">نحفظ بطاقتك على بروفايلك…</h2>
				{:else if phase === 'failed'}
					<h2 class="font-display text-2xl text-ink">لم تُحفظ البطاقة</h2>
					<p class="mt-2 text-sm text-danger">{failure}</p>
					<div class="mt-6 flex flex-wrap justify-center gap-3">
						<button class="btn-primary" onclick={save}>حاول مرة أخرى</button>
						<button class="btn-ghost" onclick={() => (phase = 'idle')}>رجوع للبطاقة</button>
					</div>
				{:else}
					<span class="mx-auto grid h-12 w-12 place-items-center rounded-full bg-[var(--color-glow)] text-white"><Icon name="check" size={22} /></span>
					<h2 class="mt-4 font-display text-2xl text-ink">بطاقتك صارت على بروفايلك</h2>
					<p class="mt-2 text-sm text-muted">لقبك: <b class="text-ink">{session.card?.arch}</b>. يراها أعضاء المجتمع على بروفايلك.</p>
					<div class="mt-6 flex flex-wrap justify-center gap-3">
						<button class="btn-primary" onclick={() => goto(profileHref())}>اعرض بروفايلي <Icon name="next" size={16} /></button>
						<button class="btn-ghost" onclick={() => (phase = 'idle')}>رجوع للبطاقة</button>
					</div>
				{/if}
			</div>
		</div>
	{/if}
</div>
