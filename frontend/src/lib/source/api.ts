import { env } from '$env/dynamic/public';
import { error } from '@sveltejs/kit';
import type { Project } from '$lib/types';
import { session } from '$lib/session.svelte';
import type { ContributionBody, ContributionResult, Fetch, ProjectData } from './types';

/**
 * The real data source: the SWB AI backend (routes/labProjects.routes.js).
 *
 * Same convention as the storefront's $lib/api.ts: `PUBLIC_API_URL` at
 * runtime, `/api` proxied by Caddy on every domain in production.
 */
export const API_BASE = env.PUBLIC_API_URL ?? 'http://localhost:4000/api';

/** The company site this app hangs off: its menu links back there. */
export const SITE_URL = (env.PUBLIC_SITE_URL || 'https://swbai.com').replace(/\/$/, '');

/** `/api/…` and `/uploads/…` paths from the API, as URLs this browser can fetch. */
export function assetUrl(path: string | null | undefined): string {
	if (!path) return '';
	if (!path.startsWith('/')) return path;
	return `${API_BASE.replace(/\/api\/?$/, '')}${path}`;
}

async function get<T>(f: Fetch, path: string): Promise<T> {
	let res: Response;
	try {
		res = await f(`${API_BASE}${path}`);
	} catch {
		error(503, 'تعذّر الاتصال بالخادم. حاول بعد قليل.');
	}
	if (res.status === 404) error(404, 'المشروع غير موجود');
	if (!res.ok) error(res.status, 'تعذّر تحميل البيانات');
	return res.json() as Promise<T>;
}

export const listProjects = (f: Fetch) =>
	get<{ projects: Project[] }>(f, '/lab/projects').then((r) => r.projects);

export const getProject = (f: Fetch, slug: string) =>
	get<ProjectData>(f, `/lab/projects/${encodeURIComponent(slug)}`);

export async function submitContribution(slug: string, body: ContributionBody): Promise<ContributionResult> {
	const res = await fetch(`${API_BASE}/lab/projects/${encodeURIComponent(slug)}/contributions`, {
		method: 'POST',
		headers: { 'Content-Type': 'application/json', ...(session.token ? { Authorization: `Bearer ${session.token}` } : {}) },
		body: JSON.stringify({ ...body, item: body.item || null, name: body.name || null, website: '' })
	});
	if (!res.ok) {
		const data = await res.json().catch(() => null);
		throw new Error(data?.error?.message ?? 'تعذّر الإرسال. حاول مرة أخرى.');
	}
	return 'sent';
}
