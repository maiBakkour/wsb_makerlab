import { error } from '@sveltejs/kit';
import { getProject } from '$source';
import { TABS, type TabKey } from '$lib/labels';

export const load = async ({ params, fetch }) => {
	const tab = (params.tab ?? 'spec') as TabKey;
	if (!TABS.some((t) => t.key === tab)) error(404, 'القسم غير موجود');
	const data = await getProject(fetch, params.slug);
	return { ...data, tab };
};
