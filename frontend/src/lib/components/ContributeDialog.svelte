<script lang="ts">
	import { submitContribution } from '$source';
	import { CONTRIB_KINDS, contribute } from '$lib/contribute.svelte';
	import type { RegItem } from '$lib/links';
	import type { Project } from '$lib/types';
	import Icon from './Icon.svelte';

	/**
	 * One form for every kind of contribution, opened in place so the visitor
	 * never leaves the page they were reading.
	 *
	 * It is the first link of the platform's chain: problem → proposed fix →
	 * contribution → review → new version. It posts to the API's review inbox
	 * (staff accept or decline it at /admin).
	 * The review build has no server, so there it is kept as a draft on the
	 * device, and the success screen says which of the two happened.
	 */
	let { project, reg = {} }: { project: Project; reg?: Record<string, RegItem> } = $props();

	let dialog: HTMLDialogElement | undefined = $state();
	let title = $state('');
	let body = $state('');
	let name = $state('');
	let result = $state<'' | 'sent' | 'draft' | 'error'>('');
	let sending = $state(false);

	/** Items grouped by kind for the "about" select. */
	const groups = $derived.by(() => {
		const g: Record<string, [string, string][]> = {};
		for (const [id, it] of Object.entries(reg)) {
			if (it.kind === 'مهارة') continue;
			(g[it.kind] ??= []).push([id, it.label]);
		}
		return Object.entries(g);
	});

	$effect(() => {
		if (!dialog) return;
		if (contribute.open && !dialog.open) {
			result = '';
			dialog.showModal();
		} else if (!contribute.open && dialog.open) dialog.close();
	});

	const close = () => (contribute.open = false);

	let message = $state('');

	async function submit(e: SubmitEvent) {
		e.preventDefault();
		sending = true;
		message = '';
		try {
			result = await submitContribution(project.id, {
				kind: contribute.kind,
				item: contribute.item,
				title: title.trim(),
				body: body.trim(),
				name: name.trim()
			});
			title = body = '';
		} catch (err) {
			result = 'error';
			message = err instanceof Error ? err.message : '';
		} finally {
			sending = false;
		}
	}
</script>

<dialog
	bind:this={dialog}
	onclose={close}
	onclick={(e) => e.target === dialog && close()}
	class="m-auto w-[min(40rem,calc(100vw-1.5rem))] rounded-2xl border border-line bg-surface p-0 text-ink shadow-2xl backdrop:bg-graphite/50 backdrop:backdrop-blur-sm"
	aria-labelledby="contrib-title"
>
	<div class="flex items-center justify-between gap-4 border-b border-line px-5 py-4 sm:px-6">
		<div>
			<h2 id="contrib-title" class="font-display text-lg text-ink">ساهم في المشروع</h2>
			<p class="text-xs text-muted">{project.name}</p>
		</div>
		<button class="grid h-9 w-9 place-items-center rounded-lg text-muted hover:bg-paper hover:text-ink" onclick={close} aria-label="إغلاق">
			<Icon name="x" />
		</button>
	</div>

	{#if result === 'sent' || result === 'draft'}
		<div class="px-5 py-10 text-center sm:px-6">
			<span class="mx-auto grid h-12 w-12 place-items-center rounded-full bg-success/10 text-success">
				<Icon name="check" size={22} />
			</span>
			{#if result === 'sent'}
				<p class="mt-4 font-semibold">وصلت مساهمتك للمراجعة</p>
				<p class="mt-1 text-sm text-muted">سيراجعها مسؤول المشروع: إن قبلها تُنشر أو تدخل الإصدار القادم.</p>
			{:else}
				<p class="mt-4 font-semibold">حُفظت مساهمتك كمسودة على هذا الجهاز</p>
				<p class="mx-auto mt-1 max-w-sm text-sm text-muted">
					الإرسال للمراجعة يُفعَّل مع تسجيل الحسابات، وستجدها جاهزة عندها.
				</p>
			{/if}
			<div class="mt-6 flex justify-center gap-3">
				<button class="btn-ghost" onclick={() => (result = '')}>مساهمة أخرى</button>
				<button class="btn-primary" onclick={close}>تم</button>
			</div>
		</div>
	{:else}
		<form class="space-y-5 px-5 py-5 sm:px-6" onsubmit={submit}>
			<fieldset>
				<legend class="label">نوع المساهمة</legend>
				<div class="mt-2 grid grid-cols-2 gap-2">
					{#each CONTRIB_KINDS as k (k.key)}
						<label
							class="flex cursor-pointer gap-3 rounded-xl border p-3 transition-colors {contribute.kind === k.key
								? 'border-ink bg-paper'
								: 'border-line hover:border-ink/40'}"
						>
							<input type="radio" name="kind" value={k.key} bind:group={contribute.kind} class="mt-1 accent-[#1c1c1e]" />
							<span>
								<span class="block text-sm font-medium">{k.label}</span>
								<span class="hidden text-xs text-muted sm:block">{k.hint}</span>
							</span>
						</label>
					{/each}
				</div>
			</fieldset>

			{#if groups.length}
				<label class="block">
					<span class="label">مرتبطة بـ</span>
					<select bind:value={contribute.item} class="mt-1.5 h-11 w-full rounded-lg border border-line bg-surface px-3 text-sm outline-none focus:border-ink">
						<option value="">المشروع كله</option>
						{#each groups as [kind, items] (kind)}
							<optgroup label={kind}>
								{#each items as [id, label] (id)}
									<option value={id}>{label}</option>
								{/each}
							</optgroup>
						{/each}
					</select>
				</label>
			{/if}

			<label class="block">
				<span class="label">العنوان</span>
				<input required bind:value={title} maxlength="120" placeholder="جملة واحدة تلخّص مساهمتك" class="mt-1.5 h-11 w-full rounded-lg border border-line px-3 text-base outline-none focus:border-ink" />
			</label>

			<label class="block">
				<span class="label">التفاصيل</span>
				<textarea required bind:value={body} rows="4" placeholder="ماذا تقترح، ولماذا؟ وإن كان خطأ: ماذا جرّبت وماذا حدث؟" class="mt-1.5 w-full rounded-lg border border-line p-3 text-base outline-none focus:border-ink"></textarea>
			</label>

			<label class="block">
				<span class="label">اسمك <span class="font-normal">(اختياري)</span></span>
				<input bind:value={name} maxlength="60" class="mt-1.5 h-11 w-full rounded-lg border border-line px-3 text-base outline-none focus:border-ink" />
			</label>

			<p class="flex gap-2 rounded-lg bg-sky p-3 text-xs leading-relaxed text-ink">
				<Icon name="layers" size={16} class="mt-0.5" />
				تصل مساهمتك لمسؤول المشروع للمراجعة: الأسئلة والأخطاء والحلول المقبولة تُنشر في مجتمع المشروع، والتعديلات والملفات المقبولة تدخل في الإصدار القادم.
			</p>

			{#if result === 'error'}
				<p class="text-sm text-danger">{message || 'تعذّر الإرسال. تحقّق من الاتصال وحاول مرة أخرى.'}</p>
			{/if}

			<div class="flex justify-end gap-3 border-t border-line pt-4">
				<button type="button" class="btn-ghost" onclick={close}>إلغاء</button>
				<button type="submit" class="btn-primary" disabled={sending}>{sending ? 'جارٍ الإرسال…' : 'أرسل للمراجعة'}</button>
			</div>
		</form>
	{/if}
</dialog>
