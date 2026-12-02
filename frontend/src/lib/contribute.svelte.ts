/**
 * The contribution dialog's state, shared by every button that opens it:
 * "ساهم في المشروع", "اقترح تعديلًا" on a stage or file, "اطرح سؤالًا".
 * Each opener says what kind of contribution it is and, when it has one,
 * which item it is about, so the form arrives already filled in.
 */
export type ContribKind = 'question' | 'issue' | 'solution' | 'edit' | 'file';

export const CONTRIB_KINDS: { key: ContribKind; label: string; hint: string }[] = [
	{ key: 'edit', label: 'تعديل على عنصر', hint: 'تصحيح أو تحسين لمرحلة أو ملف أو قطعة' },
	{ key: 'file', label: 'ملف جديد', hint: 'كود أو تصميم أو صور أو دليل' },
	{ key: 'issue', label: 'خطأ واجهته', hint: 'مشكلة ظهرت معك أثناء التنفيذ' },
	{ key: 'solution', label: 'حل مقترح', hint: 'طريقة لحل خطأ موثّق' },
	{ key: 'question', label: 'سؤال', hint: 'استفسار يجيب عنه الفريق أو المجتمع' }
];

export const contribute = $state({
	open: false,
	kind: 'edit' as ContribKind,
	item: ''
});

export function openContribute(kind: ContribKind = 'edit', item = '') {
	contribute.kind = kind;
	contribute.item = item;
	contribute.open = true;
}
