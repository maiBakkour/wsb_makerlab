<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { SITE_URL } from '$source';
	import { communityHref, query } from '$lib/links';
	import { ApiFailure, register, session, signIn } from '$lib/session.svelte';
	import AuthVisual from '$lib/components/AuthVisual.svelte';
	import { back } from '$lib/nav.svelte';

	/*
		The SWB AI site's own sign-in (frontend_website /account/login), copied
		as it is: one account for the whole site, the same /api/customers
		endpoints. The community adds nothing of its own; it only sends members
		here and takes them back after.
	*/
	let mode = $state<'in' | 'up'>('in');
	let name = $state('');
	let email = $state('');
	let whatsapp = $state('');
	let busy = $state(false);
	let password = $state('');
	let remember = $state(true);
	let show = $state(false);
	let error = $state<string | null>(null);

	const next = $derived(query(page.url).get('next') || communityHref());
	const fromCommunity = $derived(/community|projects|profile/.test(next));

	/** The API answers in English, as the SWB AI site's does; say the common ones in Arabic. */
	const ARABIC: Record<string, string> = {
		'Those credentials do not match an account': 'البريد الإلكتروني أو كلمة المرور غير صحيحة',
		'An account with that email already exists': 'يوجد حساب بهذا البريد. سجّل الدخول بدلًا من ذلك.',
		'Use at least 8 characters': 'كلمة المرور 8 أحرف على الأقل',
		'Enter a valid WhatsApp number': 'رقم واتساب غير صحيح',
		'Enter your full name': 'اكتب اسمك الكامل',
		'Enter a valid email address': 'البريد الإلكتروني غير صحيح'
	};

	async function submit(e: SubmitEvent) {
		e.preventDefault();
		error = null;
		if (mode === 'up' && name.trim().length < 2) return (error = 'اكتب اسمك الكامل');
		if (!/^\S+@\S+\.\S+$/.test(email)) return (error = 'البريد الإلكتروني غير صحيح');
		if (mode === 'up' && whatsapp.replace(/\D/g, '').length < 7) return (error = 'رقم واتساب غير صحيح');
		if (mode === 'up' && password.length < 8) return (error = 'كلمة المرور 8 أحرف على الأقل');
		if (!password) return (error = 'اكتب كلمة المرور');
		busy = true;
		try {
			if (mode === 'in') await signIn(email, password, remember);
			else await register({ fullName: name.trim(), email: email.trim(), whatsapp, password });
			await goto(next);
		} catch (err) {
			const msg = err instanceof ApiFailure ? err.message : 'حدث خطأ. حاول مرة أخرى.';
			error = ARABIC[msg] ?? msg;
		} finally {
			busy = false;
		}
	}
	$effect(() => {
		if (session.ready && session.user && !busy) goto(next, { replaceState: true });
	});

	const input =
		'h-12 w-full rounded-xl border border-line bg-surface ps-10 pe-3 text-[15px] text-ink outline-none transition-colors placeholder:text-muted/70 focus:border-signal';
</script>

<svelte:head><title>{mode === 'in' ? 'تسجيل الدخول' : 'أنشئ حسابك'} · SWB AI</title></svelte:head>

<div class="bg-paper">
	<div class="mx-auto w-full max-w-4xl px-4 py-6 sm:py-10">
		<button type="button" onclick={back} class="mb-4 flex items-center gap-1 text-sm text-muted transition-colors hover:text-ink">
			<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
			رجوع
		</button>
		{#if fromCommunity}
			<p class="mb-4 flex items-center gap-2.5 rounded-xl border border-line bg-surface px-4 py-3 text-sm text-ink">
				<span class="h-2 w-2 shrink-0 rounded-full bg-[var(--color-glow)]"></span>
				المجتمع لأصحاب الحسابات. سجّل الدخول بحسابك في SWB AI، أو أنشئ حسابًا، وترجع للمجتمع مباشرة.
			</p>
		{/if}

		<div class="flex flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-sm md:grid md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
			<div class="p-5 sm:p-8">
				<h1 class="font-display text-2xl font-semibold text-ink sm:text-[1.75rem]">{mode === 'in' ? 'مرحباً بعودتك' : 'أنشئ حسابك'}</h1>
				<p class="mt-2 text-sm leading-relaxed text-muted">
					{mode === 'in' ? 'سجّل الدخول للمتابعة إلى حسابك في SWB.' : 'حساب واحد للمتجر والطلبات والمجتمع.'}
				</p>

				<form onsubmit={submit} class="mt-7 space-y-5" novalidate>
					{#if error}
						<div class="rounded-xl border border-danger/30 bg-danger/5 px-3 py-2.5 text-sm text-danger" role="alert">{error}</div>
					{/if}

					{#if mode === 'up'}
						<label class="block">
							<span class="mb-1.5 block text-sm font-medium text-ink">الاسم الكامل</span>
							<span class="relative block">
								<svg class="pointer-events-none absolute inset-y-0 start-3 my-auto h-[18px] w-[18px] text-muted" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="12" cy="8.5" r="3.5" /><path d="M5 19.5c1.2-3.3 3.8-5 7-5s5.8 1.7 7 5" /></svg>
								<input bind:value={name} autocomplete="name" class={input} />
							</span>
						</label>
					{/if}

					<label class="block">
						<span class="mb-1.5 block text-sm font-medium text-ink">البريد الإلكتروني</span>
						<span class="relative block">
							<svg class="pointer-events-none absolute inset-y-0 start-3 my-auto h-[18px] w-[18px] text-muted" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5.5" width="18" height="13" rx="2" /><path d="m3.5 7 8.5 6 8.5-6" /></svg>
							<input bind:value={email} type="email" dir="ltr" autocomplete="email" placeholder="you@example.com" class="{input} text-start" />
						</span>
					</label>

					{#if mode === 'up'}
						<label class="block">
							<span class="mb-1.5 block text-sm font-medium text-ink">رقم واتساب</span>
							<span class="relative block">
								<svg class="pointer-events-none absolute inset-y-0 start-3 my-auto h-[18px] w-[18px] text-muted" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" /></svg>
								<input bind:value={whatsapp} type="tel" dir="ltr" autocomplete="tel" placeholder="+963 9xx xxx xxx" class="{input} text-start" />
							</span>
						</label>
					{/if}

					<label class="block">
						<span class="mb-1.5 flex items-center justify-between">
							<span class="text-sm font-medium text-ink">كلمة المرور</span>
							{#if mode === 'in'}<a href="{SITE_URL}/account/forgot" class="text-xs font-medium text-signal hover:underline">نسيت كلمة المرور؟</a>{/if}
						</span>
						<span class="relative block">
							<svg class="pointer-events-none absolute inset-y-0 start-3 my-auto h-[18px] w-[18px] text-muted" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="10.5" width="14" height="10" rx="2" /><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" /></svg>
							<input bind:value={password} type={show ? 'text' : 'password'} dir="ltr" autocomplete={mode === 'in' ? 'current-password' : 'new-password'} class="{input} text-start" />
							<button type="button" class="absolute inset-y-0 end-2 my-auto h-8 rounded-md px-2 text-xs text-muted hover:text-ink" onclick={() => (show = !show)}>{show ? 'إخفاء' : 'إظهار'}</button>
						</span>
					</label>

					{#if mode === 'in'}
						<label class="flex items-start gap-2.5 text-sm text-ink">
							<input type="checkbox" bind:checked={remember} class="mt-0.5 h-4 w-4 shrink-0 rounded border-line accent-[var(--color-signal)]" />
							<span>أبقِ الجلسة مفتوحة<span class="mt-0.5 block text-xs text-muted">أوقف هذا الخيار على حاسوب مشترك.</span></span>
						</label>
					{/if}

					<button type="submit" class="btn-primary w-full [--ctl-md:3rem]" disabled={busy}>{busy ? 'جارٍ التحميل…' : mode === 'in' ? 'تسجيل الدخول' : 'إنشاء حساب'}</button>
				</form>

				<div class="my-6 flex items-center gap-3" aria-hidden="true">
					<span class="h-px flex-1 bg-line"></span><span class="text-xs text-muted">أو</span><span class="h-px flex-1 bg-line"></span>
				</div>
				<a href="{SITE_URL}/makerspace" class="flex w-full items-center justify-center gap-2 rounded-xl border border-line bg-surface text-sm font-medium text-ink transition-colors hover:border-signal hover:text-signal" style="height:var(--ctl-md)">
					<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5.5 8h13l-1 12.5h-11L5.5 8ZM9 8V6.2a3 3 0 0 1 6 0V8" /></svg>
					تصفّح المتجر دون تسجيل الدخول
				</a>

				<div class="mt-6 text-center text-sm text-muted">
					{#if mode === 'in'}
						ليس لديك حساب؟ <button type="button" class="font-medium text-signal hover:underline" onclick={() => ((mode = 'up'), (error = null))}>إنشاء حساب</button>
					{:else}
						لديك حساب بالفعل؟ <button type="button" class="font-medium text-signal hover:underline" onclick={() => ((mode = 'in'), (error = null))}>تسجيل الدخول</button>
					{/if}
				</div>
			</div>

			<div class="order-first p-2 pb-0 min-[400px]:p-3 min-[400px]:pb-0 md:order-last md:p-3 md:ps-0">
				<AuthVisual variant={mode === 'in' ? 'signIn' : 'signUp'} />
			</div>
		</div>
	</div>
</div>
