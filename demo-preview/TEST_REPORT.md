# گزارش تست نسخه نمایشی Resane12

تاریخ تست: ۲۰۲۶-۱۲-۲۸  
محیط: Node.js v22.22.3، npm 10.9.8، Next.js 16.4.6، Production Build

## نتیجه خلاصه

| آزمون | نتیجه |
|---|---|
| `npm run typecheck` | ✅ موفق |
| `npm run build` | ✅ موفق؛ همه routeها dynamic/server-rendered |
| `npm run test:smoke` | ✅ ۴۵ از ۴۵ بررسی موفق |
| `npm run test:browser` | ✅ ۷۵ از ۷۵ بررسی مرورگر موفق |
| Console و PageError مرورگر | ✅ صفر خطا در صفحات تست‌شده |
| موبایل / تبلت / دسکتاپ | ✅ ۳۹۰×۸۴۴ / ۸۲۰×۱۱۸۰ / ۱۴۴۰×۹۰۰ |
| RTL، `lang=fa` و فونت Vazirmatn | ✅ تأیید شد |
| سرریز افقی سند | ✅ در صفحات تست‌شده مشاهده نشد |

## پوشش تست HTTP

- صفحه نخست، جشنواره‌ها و جزئیات، اخبار و جزئیات، اطلاعیه‌ها، صفحات استاتیک، ورود/ثبت‌نام/بازیابی.
- ورود با رمز اشتباه (401)، ورود شرکت‌کننده، داور و مدیر ارشد.
- محافظت `/dashboard` پس از logout و هدایت به `/login`.
- ساخت پیش‌نویس، ویرایش عنوان، تغییر وضعیت به `submitted` و مشاهده جزئیات.
- ذخیره پیش‌نویس داوری.
- همه صفحات اصلی admin شامل submissions، users، festivals، news، announcements، pages، categories، criteria، featured، provinces، counties، judges، settings و audit.
- رد دسترسی participant به API مدیریت (403) و رد API مدیریت بدون نشست (401/403).
- صفحه ناموجود (404).

## تست مرورگر

تست واقعی با Chromium و Playwright انجام شد. برای هر viewport صفحات `/`، `/login`، `/festivals` و `/news` بررسی شدند؛ همچنین ورود واقعی فرم شرکت‌کننده در موبایل، ساخت اثر از طریق فرم مرورگر، ذخیره پیش‌نویس داوری و پنل مدیر در دسکتاپ تست شد. برای هر صفحه موارد زیر بررسی شد:

- HTTP 200
- `dir=rtl` و `lang=fa`
- اعمال فونت Vazirmatn
- نبود سرریز افقی سند
- نبود Console error و Page error

## امنیت داده‌های ساختگی

- هیچ import از `../src`، `@/db`، Drizzle یا `pg` در Demo وجود ندارد.
- هیچ متغیر محیطی لازم نیست و هیچ کلید/توکن production در کد قرار ندارد.
- رمزهای نمایش داده‌شده فقط حساب‌های ساختگی آزمایشی هستند.
- نشست Demo با شناسه تصادفی در حافظه و کوکی httpOnly مدیریت می‌شود.
- دسترسی API بر اساس نقش بررسی می‌شود و تست‌های منفی فوق موفق بودند.
- این Demo هنوز برای production امن نیست؛ secure-cookie، CSRF، rate-limit و احراز هویت واقعی باید جداگانه پیاده‌سازی شوند.

## اثبات عدم تغییر فایل‌های اصلی

در پایان تست، دستورهای زیر از ریشه Repository اجرا شدند:

```bash
git diff --name-only
git status --porcelain
```

`git diff --name-only` خالی بود و تنها ورودی status، پوشه جدید و untracked `demo-preview/` بود. همچنین بررسی مسیرهای خارج از Demo بدون diff انجام شد:

```bash
git diff --quiet -- . ':(exclude)demo-preview/**'
```

نتیجه: exit code ۰؛ یعنی هیچ فایل tracked اصلی تغییر نکرده است. هیچ Commit، Merge یا تغییری روی branch اصلی انجام نشده است.

## محدودیت‌های شناخته‌شده (intentional)

- داده‌ها in-memory هستند و با restart/redeploy از بین می‌روند.
- در serverless ممکن است حافظه بین function instanceها مشترک نباشد.
- آپلود واقعی فایل، SMS، ایمیل و داوری واقعی فعال نیستند.
- برخی زیرمنوهای مدیریتی صرفاً خواندنی‌اند تا وابستگی به سرویس اصلی ایجاد نشود.
