/**
 * The platform's data model.
 *
 * The chain the whole platform is built around:
 *   problem → proposed fix → contribution → review → new version → skill guide
 *
 * Every documented item (stage, part, file, issue, skill, thread) carries a
 * stable `id`. Those ids are what skills, issues and threads point at, and what
 * a URL's `?focus=` parameter opens, so a link always lands on one exact item.
 */

export type ProjectStatus = 'idea' | 'researching' | 'prototype' | 'in-progress' | 'completed' | 'paused';
export type StageStatus = 'done' | 'in-progress' | 'not-started' | 'needs-review' | 'failed-retry';
export type IssueStatus = 'open' | 'solved';
export type SkillCategory = 'tech' | 'design' | 'practical' | 'method';
export type SkillLevel = 'beginner' | 'mid' | 'advanced';
export type ThreadType = 'question' | 'issue' | 'solution' | 'consultation' | 'tip';

export interface Project {
	id: string;
	name: string;
	summary: string;
	status: ProjectStatus;
	field: string;
	updated: string;
	/** Built in the SWB AI lab. Community projects carry `owner` instead. */
	lab: boolean;
	/** Who published a community project. */
	owner?: string;
	/** How many skills the project teaches (the list endpoint counts them). */
	skillCount?: number;
	/** Inline SVG artwork until real photos exist. Written by staff, never by visitors. */
	art?: string;
}

export interface Member {
	name: string;
	bio: string;
	skills: string[];
	links: { name: string; url: string }[];
}

export interface Info {
	duration: string;
	tools: string[];
	open: boolean;
	license: string;
	audience: string;
	langs: string;
}

export interface Similar {
	name: string;
	field: string;
	why: string;
	skill: string;
	url: string;
}

export interface Spec {
	summary: string;
	arch: { t: string; s: string }[];
	steps: { t: string; d: string }[];
	table: [string, string][];
	tech: string;
	similar: Similar[];
}

export interface Stage {
	id: string;
	title: string;
	date: string;
	status: StageStatus;
	did?: string;
	why?: string;
	tools?: string[];
	result?: string;
	problem?: string;
	next?: string;
	learned?: string;
}

export interface Part {
	id: string;
	name: string;
	fn: string;
	qty: number;
	alt?: string;
	price: number;
	url?: string;
	required: boolean;
	stage?: string;
}

export type FileKind = 'code' | 'cad' | 'pcb' | 'doc';

export interface FileItem {
	id: string;
	title: string;
	kind: FileKind;
	/** file format as shown to the visitor: INO, STL, PDF, DOCX… */
	format: string;
	size: string;
	version: string;
	/** last change: ISO date, and the member id who made it */
	updated: string;
	by: string;
	desc: string;
	/** what is inside the file, one line per part */
	contents?: string[];
	/** the stage that produced it */
	stage?: string;
	/** empty until the file is uploaded */
	url: string;
}

export interface Reference {
	id: string;
	title: string;
	desc: string;
	url: string;
	/** id of the skill this reference teaches */
	skill?: string;
	updated: string;
	by: string;
	level?: string;
	time?: string;
}

export interface Issue {
	id: string;
	title: string;
	stage: string;
	status: IssueStatus;
	cause: string;
	fix: string;
}

export interface Skill {
	id: string;
	name: string;
	cat: SkillCategory;
	level: SkillLevel;
	learn: string;
	lesson?: { title: string; url: string; min: number };
	pre?: string[];
	/** ids of stages, parts, files, references or issues where this skill is used */
	uses: string[];
	/** last change to the skill guide, and who wrote it */
	updated: string;
	by: string;
}

export interface Reply {
	author: string;
	role?: string;
	body: string;
	tags?: string[];
}

export interface Thread {
	id: string;
	type: ThreadType;
	title: string;
	/** a member id (m1…) or a visitor's display name */
	author: string;
	date: string;
	status?: IssueStatus;
	issue?: string;
	body: string;
	replies: Reply[];
}

export interface TeamEntry {
	member: string;
	role: string;
	/** skills gained in this project; `skill` links to the skill card when there is one */
	gained: { name: string; skill?: string }[];
	/** what they did here; `item` is the id of the stage, file or thread it produced */
	contrib: { title: string; type: string; item?: string }[];
}

export interface Details {
	info: Info;
	/** all of the project's files in one archive, built by the backend */
	bundle: { url: string; size: string };
	spec: Spec;
	stages: Stage[];
	parts: Part[];
	files: FileItem[];
	refs: Reference[];
	issues: Issue[];
	skills: Skill[];
	threads: Thread[];
	team: TeamEntry[];
}
