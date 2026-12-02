import type { Details, Member, Project } from '$lib/types';
import type { ContribKind } from '$lib/contribute.svelte';

/** What the project page renders: the project, its tabs, and the people it names. */
export interface ProjectData {
	project: Project;
	details: Details | null;
	members: Record<string, Member>;
}

export interface ContributionBody {
	kind: ContribKind;
	item: string;
	title: string;
	body: string;
	name: string;
}

/** `sent`: it reached the review inbox. `draft`: kept on this device (review build only). */
export type ContributionResult = 'sent' | 'draft';

export type Fetch = typeof fetch;
