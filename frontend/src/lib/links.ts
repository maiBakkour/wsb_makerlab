import { resolve } from '$app/paths';
import type { Details } from './types';
import type { FileSection, TabKey } from './labels';

/**
 * Where every documented item lives, so anything can link to anything by id.
 *
 * A skill says "used in stage-4, file-1, issue-1"; this table turns each of
 * those ids into the tab (and, in Files, the section) that shows it, plus a
 * short human label for the link itself.
 */
/**
 * On the hash router (the single-file review build) keep only the `#/…` part,
 * so links stay inside the same file even when it is opened from disk.
 */
const inPage = (p: string) => (p.includes('#') ? p.slice(p.indexOf('#')) : p);

export interface RegItem {
	tab: TabKey;
	section?: FileSection;
	kind: string;
	label: string;
}

export function registry(d: Details): Record<string, RegItem> {
	const r: Record<string, RegItem> = {};
	for (const x of d.stages) r[x.id] = { tab: 'files', section: 'stages', kind: 'مرحلة', label: x.title };
	for (const x of d.parts) r[x.id] = { tab: 'files', section: 'parts', kind: 'قطعة', label: x.name };
	for (const x of d.files) r[x.id] = { tab: 'files', section: 'docs', kind: 'ملف', label: x.title };
	for (const x of d.refs) r[x.id] = { tab: 'files', section: 'docs', kind: 'مرجع', label: x.title };
	for (const x of d.issues) r[x.id] = { tab: 'files', section: 'issues', kind: 'خطأ', label: x.title };
	for (const x of d.skills) r[x.id] = { tab: 'files', section: 'docs', kind: 'مهارة', label: x.name };
	for (const x of d.threads) r[x.id] = { tab: 'community', kind: 'نقاش', label: x.title };

	// Catch broken references while writing content, not after publishing.
	if (import.meta.env.DEV) {
		const check = (from: string, to?: string) =>
			to && !r[to] && console.warn(`[makerlab] broken link: ${from} → ${to}`);
		d.skills.forEach((s) => s.uses.forEach((u) => check(s.id, u)));
		d.parts.forEach((p) => check(p.id, p.stage));
		d.issues.forEach((i) => check(i.id, i.stage));
		d.threads.forEach((t) => check(t.id, t.issue));
		d.refs.forEach((x) => check(x.id, x.skill));
		d.files.forEach((x) => check(x.id, x.stage));
	}
	return r;
}

/** A tab of a project, with optional query (`focus`, `s`, `issue`). */
export function tabHref(slug: string, tab: TabKey, query: Record<string, string> = {}) {
	const path = inPage(resolve('/projects/[slug]/[[tab]]', { slug, tab: tab === 'spec' ? undefined : tab }));
	const qs = new URLSearchParams(query).toString();
	return qs ? `${path}?${qs}` : path;
}

/** A link that opens the right tab, the right section, and scrolls to the item. */
export function itemHref(slug: string, reg: Record<string, RegItem>, id: string) {
	const it = reg[id];
	if (!it) return tabHref(slug, 'spec');
	return tabHref(slug, it.tab, { focus: id });
}

export const projectHref = (slug: string) => inPage(resolve('/projects/[slug]/[[tab]]', { slug }));
export const homeHref = () => inPage(resolve('/'));
export const projectsHref = () => inPage(resolve('/projects'));
export const communityHref = (section = '') =>
	inPage(resolve('/community')) + (section ? `?s=${section}` : '');

/**
 * The query of the current page. On the server/path router it is the URL's own
 * search; on the hash router (the single-file review build) it lives after the
 * `?` inside the hash, so read it from there when the normal one is empty.
 */
export function query(url: URL): URLSearchParams {
	if (url.search) return url.searchParams;
	const i = url.hash.indexOf('?');
	return new URLSearchParams(i >= 0 ? url.hash.slice(i + 1) : '');
}

export const loginHref = (next = '') =>
	inPage(resolve('/account/login')) + (next ? `?next=${encodeURIComponent(next)}` : '');
export const profileHref = () => inPage(resolve('/profile'));
export const cardHref = () => inPage(resolve('/community/card'));
