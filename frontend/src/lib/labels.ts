import type {
	IssueStatus,
	ProjectStatus,
	SkillCategory,
	SkillLevel,
	StageStatus,
	ThreadType
} from './types';

/*
	Every label and every status colour, in one place.

	Tones use the SWB AI semantics and nothing else:
	  success  green   finished / solved / accepted
	  warn     orange  waiting on someone / open
	  accent   tint    moving right now
	  muted    grey    not started / idea
*/
export type Tone = 'success' | 'warn' | 'accent' | 'muted';

export const PROJECT_STATUS: Record<ProjectStatus, [string, Tone]> = {
	idea: ['فكرة', 'muted'],
	researching: ['قيد البحث', 'muted'],
	prototype: ['نموذج أولي', 'accent'],
	'in-progress': ['قيد التنفيذ', 'accent'],
	completed: ['مكتمل', 'success'],
	paused: ['متوقف', 'warn']
};

export const STAGE_STATUS: Record<StageStatus, [string, Tone]> = {
	done: ['مكتملة', 'success'],
	'in-progress': ['قيد التنفيذ', 'accent'],
	'not-started': ['لم تبدأ', 'muted'],
	'needs-review': ['تحتاج مراجعة', 'warn'],
	'failed-retry': ['فشلت وتُعاد', 'warn']
};

export const ISSUE_STATUS: Record<IssueStatus, [string, Tone]> = {
	open: ['مفتوحة', 'warn'],
	solved: ['محلولة', 'success']
};

export const SKILL_CAT: Record<SkillCategory, string> = {
	tech: 'تقنية',
	design: 'تصميمية',
	practical: 'تنفيذية',
	method: 'منهجية'
};

export const SKILL_LEVEL: Record<SkillLevel, [string, number]> = {
	beginner: ['تمهيدي', 1],
	mid: ['متوسط', 2],
	advanced: ['متقدم', 3]
};

/** The filter row of "files & skills": every row in that list is one of these. */
export const DOC_FILTERS = [
	{ key: 'code', label: 'كود' },
	{ key: 'cad', label: 'CAD' },
	{ key: 'pcb', label: 'دارات PCB' },
	{ key: 'doc', label: 'مستندات' },
	{ key: 'ref', label: 'مراجع' },
	{ key: 'skill', label: 'مهارات' }
] as const;

export type DocFilter = (typeof DOC_FILTERS)[number]['key'];

export const THREAD_TYPE: Record<ThreadType, string> = {
	question: 'سؤال',
	issue: 'خطأ',
	solution: 'حل',
	consultation: 'استشارة',
	tip: 'نصيحة'
};

export const TABS = [
	{ key: 'spec', label: 'التوصيف' },
	{ key: 'files', label: 'الملفات' },
	{ key: 'community', label: 'المجتمع' },
	{ key: 'team', label: 'الفريق' }
] as const;

export type TabKey = (typeof TABS)[number]['key'];

/** The four parts of the Files tab. */
export const FILE_SECTIONS = [
	{ key: 'stages', label: 'مراحل التنفيذ' },
	{ key: 'parts', label: 'القطع' },
	{ key: 'docs', label: 'الملفات والمهارات' },
	{ key: 'issues', label: 'الأخطاء وحلولها' }
] as const;

export type FileSection = (typeof FILE_SECTIONS)[number]['key'];

export const money = (n: number) => '$' + (Math.round(n * 100) / 100).toFixed(2).replace(/\.00$/, '');

/** 2026-11-28 → 28 نوفمبر 2026, in Arabic but with Latin digits like the SWB site. */
export const date = (iso: string) =>
	new Date(iso + 'T00:00:00').toLocaleDateString('ar-SY-u-nu-latn', {
		day: 'numeric',
		month: 'long',
		year: 'numeric'
	});
