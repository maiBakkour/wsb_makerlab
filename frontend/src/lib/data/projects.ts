import type { Details, Member, Project } from '$lib/types';
import { linerun } from './linerun';

/*
	Sample content, used only by the single-file review build (PREVIEW=1).
	The real site reads everything from the API (GET /api/lab/projects); the
	backend seeds the same content (backend/src/db/labSeedData.js).
*/

export const LINKS = { company: 'https://swbai.com' };

const ART_LINERUN =
	'<svg viewBox="0 0 400 220" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path d="M-10 165 C80 165 100 85 200 85 S330 155 410 95" fill="none" stroke="var(--color-ink)" stroke-width="12" stroke-linecap="round"/><g transform="translate(198 87) rotate(-8)"><rect x="-22" y="-26" width="34" height="9" rx="3" fill="var(--color-ink)"/><rect x="-22" y="17" width="34" height="9" rx="3" fill="var(--color-ink)"/><rect x="-30" y="-17" width="62" height="34" rx="7" fill="var(--color-glow)"/><circle cx="26" cy="-10" r="2.6" fill="#fff"/><circle cx="26" cy="-5" r="2.6" fill="#fff"/><circle cx="26" cy="0" r="2.6" fill="#fff"/><circle cx="26" cy="5" r="2.6" fill="#fff"/><circle cx="26" cy="10" r="2.6" fill="#fff"/></g></svg>';

export const PROJECTS: Project[] = [
	{ id: 'linerun', name: 'روبوت تتبع الخط LineRun', summary: 'روبوت صغير بأقل من 25 دولارًا يتبع خطًا أسود، موثّق بأخطائه الحقيقية ليتعلم منه المبتدئ.', status: 'in-progress', field: 'روبوتات', updated: '2026-11-28', lab: true, art: ART_LINERUN },
	{ id: 'robotic-arm', name: 'ذراع روبوتية تعليمية', summary: 'ذراع بثلاث درجات حرية مطبوعة بالكامل لتعليم الحركة العكسية.', status: 'prototype', field: 'روبوتات', updated: '2026-11-12', lab: true },
	{ id: 'air-station', name: 'محطة رصد جودة الهواء', summary: 'محطة صغيرة تقيس الغبار الدقيق والحرارة والرطوبة وتعرضها على لوحة معلومات.', status: 'in-progress', field: 'إلكترونيات', updated: '2026-11-20', lab: true },
	{ id: 'bt-car', name: 'سيارة تتحكم بها عبر البلوتوث', summary: 'سيارة بأربع عجلات يقودها الهاتف، مناسبة لأول مشروع روبوتات.', status: 'completed', field: 'روبوتات', updated: '2026-09-30', lab: true },
	{ id: 'smart-plant', name: 'نظام ري ذكي للنباتات', summary: 'يقيس رطوبة التربة ويسقي النبات تلقائيًا ويرسل تنبيهًا عند نفاد الماء.', status: 'researching', field: 'إلكترونيات', updated: '2026-11-02', lab: false, owner: 'ليث م.' },
	{ id: 'obstacle-bot', name: 'روبوت تجنب العوائق', summary: 'روبوت يتجول بحرية ويتفادى العوائق بحساس فوق صوتي.', status: 'idea', field: 'روبوتات', updated: '2026-10-18', lab: false, owner: 'رنا ك.' },
	{ id: 'solar-tracker', name: 'متتبع للشمس للألواح الشمسية', summary: 'قاعدة متحركة توجّه اللوح نحو الشمس لرفع كفاءة التوليد.', status: 'paused', field: 'ميكانيك', updated: '2026-08-15', lab: false, owner: 'سامر ع.' },
	{ id: 'led-matrix', name: 'شاشة LED تفاعلية', summary: 'مصفوفة إضاءة تعرض نصوصًا ورسومًا متحركة وتتفاعل مع الصوت.', status: 'completed', field: 'برمجة', updated: '2026-09-05', lab: true }
];

/** Members are defined once here and referenced everywhere by id. */
export const MEMBERS: Record<string, Member> = {
	karam: { name: 'كرم الحلبي', bio: 'مهندس إلكترونيات يقود مشاريع الروبوتات التعليمية ويحب شرح الأخطاء أكثر من النجاحات.', skills: ['تصميم الدارات', 'برمجة المتحكمات', 'التحكم PID'], links: [{ name: 'LinkedIn', url: '' }, { name: 'GitHub', url: '' }] },
	mais: { name: 'ميس درويش', bio: 'مصممة ميكانيكية تعمل على الهياكل المطبوعة والدارات المطبوعة.', skills: ['CAD', 'تصميم PCB', 'الطباعة ثلاثية الأبعاد'], links: [{ name: 'LinkedIn', url: '' }] },
	omar: { name: 'عمر السعدي', bio: 'مسؤول الاختبار والتوثيق، يحوّل كل تجربة إلى خطوات يستطيع غيره تكرارها.', skills: ['الاختبار', 'التوثيق التقني', 'استكشاف الأخطاء'], links: [] }
};

/** Projects without an entry here show a "being documented" state. */
export const DETAILS: Record<string, Details> = { linerun };

