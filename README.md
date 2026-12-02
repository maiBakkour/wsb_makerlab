# مشاريع مختبر الصنّاع (SWB AI Maker Lab)

موقع المشاريع المفتوحة لـ SWB AI مع الباك إند الخاص به. كل مشروع موثّق بمراحله وقطعه وملفاته وأخطائه، وكل مشروع مسار تعلّم بمهاراته. الزوار يساهمون (سؤال، خطأ، حل، تعديل، ملف)، وفريق المختبر يراجع من صفحة `/admin`.

```
backend/    API: Node + Express + PostgreSQL + zod (نفس هيكلية باك موقع SWB AI)
frontend/   الموقع: SvelteKit + Svelte 5 + Tailwind 4 (نفس ثيم موقع SWB AI)
docker-compose.yml   تشغيل الثلاثة معًا (قاعدة البيانات، الـ API، الموقع)
```

## التشغيل على الكمبيوتر

تحتاج Node 22 أو أحدث، و PostgreSQL.

```sh
# 1) قاعدة البيانات (مرة واحدة)
createdb makerlab

# 2) الـ API
cd backend
cp .env.example .env          # عدّل DATABASE_URL وكلمة مرور المالك
npm install
npm run seed                  # ينشئ حساب المالك والمشاريع التجريبية
npm run dev                   # http://localhost:4000/api/health

# 3) الموقع (نافذة ثانية)
cd frontend
cp .env.example .env
npm install
npm run dev -- --port 5175    # http://localhost:5175
```

الجداول تُنشأ تلقائيًا عند تشغيل الـ API، لا يوجد migration يدوي.

**جرّب:** افتح مشروعًا ← «اطرح سؤالًا» ← ادخل `http://localhost:5175/admin` بالبريد وكلمة المرور من `backend/.env` ← «اقبل وانشر» ← يظهر السؤال في مجتمع المشروع. ومن «ملفات المشاريع» ارفع ملفًا ← يعمل زر التحميل وزر «تحميل كل الملفات».

## بـ Docker

```sh
cp backend/.env.example backend/.env    # ضع JWT_SECRET و SEED_OWNER_PASSWORD و CORS_ORIGINS
docker compose up -d --build
```

الموقع على المنفذ 5175 والـ API على 4000. على السيرفر ضعهما خلف reverse proxy (Caddy أو nginx): `/api/*` إلى `backend:4000`، والباقي إلى `frontend:3000`، وعدّل `PUBLIC_API_URL` و `SITE_ORIGIN` و `CORS_ORIGINS` إلى الدومين الحقيقي. لإضافة المشاريع التجريبية في الإنتاج: `SEED_LAB_DEMO=yes` لأول تشغيل فقط.

## الربط مع موقع الشركة

- **الآن:** تاب «المشاريع» في قائمة موقع SWB AI يفتح هذا الموقع، وقائمة هذا الموقع (المنتجات، مساحة الصنّاع، من نحن) ترجع لموقع الشركة عبر `PUBLIC_SITE_URL`.
- **لاحقًا، الدمج في باك الشركة:** الملفات مكتوبة بنفس أسماء وأماكن باك الشركة، فتُنقل كما هي:
  `src/routes/labProjects.routes.js`، `src/services/zipArchive.js`، `src/db/seedLab.js`، `src/db/labSeedData.js`، وقسم «Maker Lab projects» من `src/db/schema.sql`. جدولا `users` و`settings` موجودان أصلًا هناك، وصفحة `/admin` تحلّ محلها صفحة في لوحة تحكم الشركة.

## الـ API

كل المسارات تحت `/api`.

| | |
|---|---|
| `GET /lab/projects` | المشاريع المنشورة |
| `GET /lab/projects/:slug` | مشروع كامل (التوصيف، المراحل، القطع، الملفات، المهارات، الأخطاء، المجتمع، الفريق) |
| `GET /lab/projects/:slug/files/:key` | تحميل ملف باسمه الحقيقي |
| `GET /lab/projects/:slug/bundle.zip` | كل ملفات المشروع في ZIP |
| `POST /lab/projects/:slug/contributions` | مساهمة زائر (محدودة المعدّل) |
| `POST /auth/login` ، `GET /auth/me` | دخول فريق المختبر |
| `/lab/projects/admin/…` | المراجعة، المشاريع، العناصر، رفع الملفات، الأعضاء، الردود (editor فأعلى؛ الحذف admin) |

التفاصيل والحقول في `backend/src/routes/labProjects.routes.js`، والاختبارات في `backend/test/` (`npm test` على قاعدة بيانات حقيقية).

## ما لم يُبنَ بعد

- شاشة لإضافة مشروع ومراحله ومهاراته من الواجهة (الـ API جاهز: `PUT /lab/projects/admin/projects/:slug/items/:key`).
- إرفاق ملف مع مساهمة الزائر.
- ملف مهني لكل عضو مرتبط بحسابه.
