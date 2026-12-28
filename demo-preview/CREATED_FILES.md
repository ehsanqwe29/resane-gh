# فهرست فایل‌های ایجادشده

تمام فایل‌های منبع و مستندات زیر داخل `demo-preview/` ایجاد شده‌اند. پوشه‌های `node_modules/` و `.next/` و همچنین `tsconfig.tsbuildinfo` خروجی build هستند و در `.gitignore` قرار دارند.

## فایل‌های ریشه و تنظیمات

- `demo-preview/.env.example`
- `demo-preview/.gitignore`
- `demo-preview/CREATED_FILES.md`
- `demo-preview/DEPLOY.md`
- `demo-preview/README.md`
- `demo-preview/TEST_REPORT.md`
- `demo-preview/next-env.d.ts`
- `demo-preview/next.config.ts`
- `demo-preview/package.json`
- `demo-preview/package-lock.json`
- `demo-preview/postcss.config.mjs`
- `demo-preview/tsconfig.json`

## دارایی‌ها و اسکریپت‌های تست

- `demo-preview/public/favicon.svg`
- `demo-preview/public/images/hero.jpg` (کپی از دارایی پروژه اصلی، بدون تغییر اصل)
- `demo-preview/scripts/smoke-test.mjs`
- `demo-preview/scripts/browser-smoke.mjs`

## صفحات عمومی

- `demo-preview/src/app/(site)/layout.tsx`
- `demo-preview/src/app/(site)/page.tsx`
- `demo-preview/src/app/(site)/festivals/page.tsx`
- `demo-preview/src/app/(site)/festivals/[slug]/page.tsx`
- `demo-preview/src/app/(site)/news/page.tsx`
- `demo-preview/src/app/(site)/news/[slug]/page.tsx`
- `demo-preview/src/app/(site)/announcements/page.tsx`
- `demo-preview/src/app/(site)/pages/[slug]/page.tsx`
- `demo-preview/src/app/(site)/login/page.tsx`
- `demo-preview/src/app/(site)/register/page.tsx`
- `demo-preview/src/app/(site)/forgot/page.tsx`
- `demo-preview/src/app/(site)/forbidden/page.tsx`

## صفحات شرکت‌کننده و داوری

- `demo-preview/src/app/dashboard/layout.tsx`
- `demo-preview/src/app/dashboard/page.tsx`
- `demo-preview/src/app/dashboard/submissions/new/page.tsx`
- `demo-preview/src/app/dashboard/submissions/[id]/page.tsx`
- `demo-preview/src/app/jury/layout.tsx`
- `demo-preview/src/app/jury/page.tsx`
- `demo-preview/src/app/jury/[id]/page.tsx`

## صفحات مدیریت

- `demo-preview/src/app/admin/layout.tsx`
- `demo-preview/src/app/admin/page.tsx`
- `demo-preview/src/app/admin/[resource]/page.tsx`
- `demo-preview/src/app/admin/submissions/page.tsx`
- `demo-preview/src/app/admin/submissions/[id]/page.tsx`
- `demo-preview/src/app/admin/users/page.tsx`
- `demo-preview/src/app/admin/judges/page.tsx`
- `demo-preview/src/app/admin/settings/page.tsx`
- `demo-preview/src/app/admin/audit/page.tsx`

## APIهای نمایشی

- `demo-preview/src/app/api/health/route.ts`
- `demo-preview/src/app/api/auth/login/route.ts`
- `demo-preview/src/app/api/auth/logout/route.ts`
- `demo-preview/src/app/api/auth/register/route.ts`
- `demo-preview/src/app/api/auth/reset/route.ts`
- `demo-preview/src/app/api/auth/me/route.ts`
- `demo-preview/src/app/api/auth/change-password/route.ts`
- `demo-preview/src/app/api/submissions/route.ts`
- `demo-preview/src/app/api/submissions/[id]/route.ts`
- `demo-preview/src/app/api/submissions/[id]/transition/route.ts`
- `demo-preview/src/app/api/jury/assignments/[id]/route.ts`
- `demo-preview/src/app/api/jury/assignments/[id]/recuse/route.ts`
- `demo-preview/src/app/api/admin/[resource]/route.ts`
- `demo-preview/src/app/api/admin/[resource]/[id]/route.ts`
- `demo-preview/src/app/api/admin/judges/route.ts`
- `demo-preview/src/app/api/admin/judges/[id]/route.ts`
- `demo-preview/src/app/api/admin/settings/route.ts`

## layout، خطا و استایل سراسری

- `demo-preview/src/app/layout.tsx`
- `demo-preview/src/app/globals.css`
- `demo-preview/src/app/error.tsx`
- `demo-preview/src/app/not-found.tsx`

## کامپوننت‌ها

- `demo-preview/src/components/api-client.ts`
- `demo-preview/src/components/auth-forms.tsx`
- `demo-preview/src/components/cards.tsx`
- `demo-preview/src/components/evaluation-form.tsx`
- `demo-preview/src/components/forms.tsx`
- `demo-preview/src/components/panel-shell.tsx`
- `demo-preview/src/components/resource-manager.tsx`
- `demo-preview/src/components/site-header.tsx`
- `demo-preview/src/components/slider.tsx`
- `demo-preview/src/components/submission-form.tsx`
- `demo-preview/src/components/ticker.tsx`
- `demo-preview/src/components/ui.tsx`

## کتابخانه‌های داده و منطق Demo

- `demo-preview/src/lib/fake-data.ts`
- `demo-preview/src/lib/auth.ts`
- `demo-preview/src/lib/admin-resources.ts`
- `demo-preview/src/lib/normalize.ts`
- `demo-preview/src/lib/rbac.ts`
- `demo-preview/src/lib/settings.ts`
- `demo-preview/src/lib/workflow.ts`
