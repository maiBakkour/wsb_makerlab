# frontend: موقع مشاريع مختبر الصنّاع

SvelteKit 2 + Svelte 5 + Tailwind 4 + TypeScript، بنفس ثيم وحزمة موقع SWB AI. يقرأ كل شيء من الـ API في `../backend`.

```sh
cp .env.example .env
npm install
npm run dev -- --port 5175
```

| ماذا | أين |
|---|---|
| الاتصال بالـ API | `src/lib/source/api.ts` |
| صفحة المراجعة لفريق المختبر | `src/routes/admin/+page.svelte` (الرابط `/admin`) |
| أشكال البيانات | `src/lib/types.ts` |
| الألوان والخطوط | `src/routes/layout.css` |
| بيانات نسخة المعاينة فقط | `src/lib/data/` (`npm run build:preview` يبني ملف HTML واحدًا بدون سيرفر) |
