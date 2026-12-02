import { error } from '@sveltejs/kit';
import { DETAILS, MEMBERS, PROJECTS } from '$lib/data/projects';
import type { ContributionBody, ContributionResult, Fetch, ProjectData } from './types';

/**
 * The review build's data source (PREVIEW=1): the sample content in
 * $lib/data, no server. Swapped in for ./api.ts by the `$source` alias in
 * vite.config.ts, so the pages never know which one they are talking to.
 */
export const API_BASE = '';
export const SITE_URL = 'https://swbai.com';
export const assetUrl = (path: string | null | undefined) => path ?? '';

export const listProjects = async (_f: Fetch) =>
	PROJECTS.map((p) => ({ ...p, skillCount: DETAILS[p.id]?.skills.length ?? 0 }));

export async function getProject(_f: Fetch, slug: string): Promise<ProjectData> {
	const project = PROJECTS.find((p) => p.id === slug);
	if (!project) error(404, 'المشروع غير موجود');
	return { project, details: DETAILS[slug] ?? null, members: MEMBERS };
}

/** No server to send to: keep it on this device, and say so. */
export async function submitContribution(slug: string, body: ContributionBody): Promise<ContributionResult> {
	try {
		const key = 'swb-makerlab:drafts';
		const all = JSON.parse(localStorage.getItem(key) || '[]');
		all.push({ project: slug, ...body, at: new Date().toISOString() });
		localStorage.setItem(key, JSON.stringify(all));
	} catch {
		/* storage unavailable: the message still holds */
	}
	return 'draft';
}
