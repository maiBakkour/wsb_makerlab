<script lang="ts">
	/**
	 * /admin: the review step of the chain, for staff.
	 *
	 *   المساهمات      what visitors sent. Accepting a question, an error or a fix
	 *                  publishes it in the project's community; edits and files
	 *                  are accepted here and applied by uploading below.
	 *   ملفات المشاريع  each project's file items and their uploads; the site's
	 *                  download buttons and the project ZIP follow them.
	 *
	 * When this merges into the SWB AI site, this page's job moves to the
	 * company dashboard (Maker Lab → Lab projects) and this route goes.
	 */
	import { onMount } from 'svelte';
	import { API_BASE } from '$source';
	import {
		admin,
		session,
		type AdminProject,
		type ContribStatus,
		type Contribution,
		type FileRow
	} from '$lib/admin.svelte';
	import { date } from '$lib/labels';

	const KIND: Record<Contribution['kind'], string> = {
		question: 'سؤال',
		issue: 'خطأ',
		solution: 'حل مقترح',
		edit: 'تعديل على عنصر',
		file: 'ملف جديد'
	};
	const STATUS: Record<ContribStatus, string> = { new: 'جديدة', accepted: 'مقبولة', declined: 'مرفوضة' };
	const PUBLISHES = ['question', 'issue', 'solution'];

	let ready = $state(false);
	onMount(() => {
		session.restore();
		ready = true;
	});

	// sign in
	let email = $state('');
	let password = $state('');
	let signingIn = $state(false);
	let loginError = $state('');

	async function signIn(e: SubmitEvent) {
		e.preventDefault();
		signingIn = true;
		loginError = '';
		try {
			const r = await admin.login(email.trim(), password);
			session.set(r.accessToken, r.user);
			password = '';
		} catch (err) {
			loginError = err instanceof Error ? err.message : 'تعذّر تسجيل الدخول';
		} finally {
			signingIn = false;
		}
	}

	// panel
	let tab = $state<'inbox' | 'files'>('inbox');
	let status = $state<'' | ContribStatus>('new');
	let rows = $state<Contribution[]>([]);
	let newCount = $state(0);
	let loading = $state(false);
	let notes = $state<Record<string, string>>({});
	let busy = $state<string | null>(null);
	let flash = $state('');
	let failure = $state('');

	let projects = $state<AdminProject[]>([]);
	let project = $state('');
	let files = $state<FileRow[]>([]);

	const say = (text: string) => {
		flash = text;
		failure = '';
		setTimeout(() => (flash = ''), 2500);
	};
	const fail = (err: unknown) => (failure = err instanceof Error ? err.message : 'حدث خطأ');

	$effect(() => {
		if (!session.token) return;
		let stale = false;
		loading = true;
		admin
			.contributions(status)
			.then((r) => {
				if (stale) return;
				rows = r.contributions;
				newCount = r.newCount;
			})
			.catch((err) => !stale && fail(err))
			.finally(() => !stale && (loading = false));
		return () => (stale = true);
	});

	$effect(() => {
		if (!session.token) return;
		admin
			.projects()
			.then((list) => {
				projects = list;
				if (!project) project = list.find((p) => p.published)?.id ?? '';
			})
			.catch(fail);
	});

	$effect(() => {
		if (!session.token || !project || tab !== 'files') return;
		let stale = false;
		admin
			.files(project)
			.then((list) => !stale && (files = list))
			.catch((err) => !stale && fail(err));
		return () => (stale = true);
	});

	async function review(c: Contribution, next: ContribStatus) {
		busy = c.id;
		try {
			const updated = await admin.review(c.id, { status: next, adminNote: notes[c.id]?.trim() || null });
			rows = status ? rows.filter((r) => r.id !== c.id) : rows.map((r) => (r.id === c.id ? updated : r));
			if (c.status === 'new') newCount = Math.max(0, newCount - 1);
			say(updated.threadId && next === 'accepted' ? 'قُبلت ونُشرت في مجتمع المشروع' : 'تم الحفظ');
		} catch (err) {
			fail(err);
		} finally {
			busy = null;
		}
	}

	async function upload(f: FileRow, input: HTMLInputElement) {
		const file = input.files?.[0];
		if (!file) return;
		busy = f.id;
		try {
			const updated = await admin.upload(project, f.id, file);
			files = files.map((x) => (x.id === f.id ? { ...x, ...updated } : x));
			say('تم رفع الملف');
		} catch (err) {
			fail(err);
		} finally {
			busy = null;
			input.value = '';
		}
	}
</script>

<svelte:head>
	<title>المراجعة · مختبر الصنّاع</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<section class="min-h-[70vh] bg-paper py-10">
	<div class="mx-auto max-w-4xl px-4 lg:px-8">
		{#if !API_BASE}
			<div class="card p-8 text-center text-muted">صفحة المراجعة تحتاج السيرفر، وهي غير متاحة في نسخة المعاينة.</div>
		{:else if !ready}
			<p class="text-sm text-muted">جارٍ التحميل…</p>
		{:else if !session.token}
			<form class="card mx-auto max-w-sm space-y-4 p-6" onsubmit={signIn}>
				<h1 class="font-display text-xl text-ink">دخول فريق المختبر</h1>
				<label class="block">
					<span class="label">البريد الإلكتروني</span>
					<input type="email" required bind:value={email} dir="ltr" class="mt-1.5 h-11 w-full rounded-lg border border-line bg-surface px-3 text-base outline-none focus:border-ink" />
				</label>
				<label class="block">
					<span class="label">كلمة المرور</span>
					<input type="password" required bind:value={password} dir="ltr" class="mt-1.5 h-11 w-full rounded-lg border border-line bg-surface px-3 text-base outline-none focus:border-ink" />
				</label>
				{#if loginError}<p class="text-sm text-danger">{loginError}</p>{/if}
				<button class="btn-primary w-full" disabled={signingIn}>{signingIn ? 'جارٍ الدخول…' : 'دخول'}</button>
			</form>
		{:else}
			<div class="flex flex-wrap items-center justify-between gap-3">
				<div>
					<h1 class="font-display text-2xl text-ink">المراجعة</h1>
					<p class="text-sm text-muted">قبول السؤال أو الخطأ أو الحل ينشره في مجتمع المشروع.</p>
				</div>
				<div class="flex items-center gap-3 text-sm text-muted">
					<span dir="ltr">{session.user?.email}</span>
					<button class="link" onclick={() => session.clear()}>خروج</button>
				</div>
			</div>

			<div class="mt-6 flex flex-wrap gap-2">
				<button class="chip" aria-pressed={tab === 'inbox'} onclick={() => (tab = 'inbox')}>
					المساهمات {#if newCount}<span class="tech text-[11px] opacity-70">{newCount}</span>{/if}
				</button>
				<button class="chip" aria-pressed={tab === 'files'} onclick={() => (tab = 'files')}>ملفات المشاريع</button>
			</div>

			{#if flash}<p class="mt-4 rounded-lg bg-success/10 px-3 py-2 text-sm text-success">{flash}</p>{/if}
			{#if failure}<p class="mt-4 rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">{failure}</p>{/if}

			{#if tab === 'inbox'}
				<select bind:value={status} class="mt-4 h-10 rounded-lg border border-line bg-surface px-3 text-sm" aria-label="الحالة">
					<option value="">كل الحالات</option>
					<option value="new">جديدة</option>
					<option value="accepted">مقبولة</option>
					<option value="declined">مرفوضة</option>
				</select>

				{#if loading}
					<p class="mt-6 text-sm text-muted">جارٍ التحميل…</p>
				{:else if !rows.length}
					<div class="card mt-4 p-8 text-center text-sm text-muted">لا شيء هنا.</div>
				{:else}
					<ul class="mt-4 space-y-3">
						{#each rows as c (c.id)}
							<li class="card p-5">
								<div class="flex flex-wrap items-center gap-2 text-xs text-muted">
									<span class="rounded-full bg-paper px-2 py-0.5 font-medium text-ink">{KIND[c.kind]}</span>
									<span>{c.project?.name}</span>
									<span>·</span>
									<span>مرتبطة بـ: {#if c.item}<span class="tech">{c.item}</span>{:else}المشروع كله{/if}</span>
									<span class="ms-auto">{date(c.createdAt.slice(0, 10))}</span>
								</div>
								<h2 class="mt-2 font-semibold text-ink">{c.title}</h2>
								<p class="mt-1 text-sm whitespace-pre-line text-ink/80">{c.body}</p>
								<p class="mt-2 text-xs text-muted">من: {c.name || 'زائر'}</p>
								{#if c.status === 'new'}
									<input bind:value={notes[c.id]} placeholder="ملاحظة داخلية (اختياري)" class="mt-3 h-10 w-full rounded-lg border border-line bg-surface px-3 text-sm outline-none focus:border-ink" />
									<div class="mt-3 flex flex-wrap items-center gap-2">
										<button class="btn-primary btn-sm" disabled={busy === c.id} onclick={() => review(c, 'accepted')}>
											{PUBLISHES.includes(c.kind) ? 'اقبل وانشر في المجتمع' : 'اقبل'}
										</button>
										<button class="btn-ghost btn-sm" disabled={busy === c.id} onclick={() => review(c, 'declined')}>ارفض</button>
										{#if !PUBLISHES.includes(c.kind)}
											<span class="text-xs text-muted">التعديلات والملفات تُطبَّق يدويًا: ارفع الملف الجديد من «ملفات المشاريع».</span>
										{/if}
									</div>
								{:else}
									<p class="mt-3 text-xs text-muted">
										{STATUS[c.status]}{c.threadId ? ' · نُشرت في المجتمع' : ''}{c.adminNote ? ` · ${c.adminNote}` : ''}
									</p>
								{/if}
							</li>
						{/each}
					</ul>
				{/if}
			{:else}
				<select bind:value={project} class="mt-4 h-10 rounded-lg border border-line bg-surface px-3 text-sm" aria-label="المشروع">
					{#each projects as p (p.id)}
						<option value={p.id} disabled={!p.published}>{p.name}{p.published ? '' : ' (مسودة)'}</option>
					{/each}
				</select>
				{#if !files.length}
					<div class="card mt-4 p-8 text-center text-sm text-muted">لا ملفات في هذا المشروع.</div>
				{:else}
					<ul class="card mt-4 divide-y divide-line">
						{#each files as f (f.id)}
							<li class="flex flex-wrap items-center gap-3 px-4 py-3">
								<div class="min-w-0 flex-1">
									<p class="truncate text-sm font-medium text-ink">{f.title}</p>
									<p class="tech text-xs text-muted">{f.id} · {f.format} · v{f.version}{f.size ? ` · ${f.size}` : ''}</p>
								</div>
								<span class="text-xs {f.url ? 'text-success' : 'text-muted'}">{f.url ? 'مرفوع' : 'لم يُرفع'}</span>
								<label class="btn-ghost btn-sm cursor-pointer" class:opacity-50={busy === f.id}>
									{f.url ? 'استبدل' : 'ارفع'}
									<input type="file" class="sr-only" disabled={busy === f.id} onchange={(e) => upload(f, e.currentTarget)} />
								</label>
							</li>
						{/each}
					</ul>
				{/if}
			{/if}
		{/if}
	</div>
</section>
