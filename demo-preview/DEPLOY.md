# راهنمای انتشار آنلاین Demo

## سرویس پیشنهادی: Vercel (پلن رایگان/Hobby، طبق شرایط حساب)

Vercel برای Next.js App Router طراحی شده و مستند رسمی آن پشتیبانی از Next.js 16 را اعلام می‌کند: [Next.js on Vercel](https://vercel.com/docs/frameworks/full-stack/nextjs). این Demo نیز با Next 16.4.6 و React 19 ساخته شده است.

### ۱. آماده‌سازی پروژه

فقط پوشه `demo-preview/` را به‌عنوان پروژه جداگانه در Vercel وارد کنید یا در پروژه Git موجود، **Root Directory** را دقیقاً روی `demo-preview` بگذارید. ریشه parent را deploy نکنید؛ این کار می‌تواند فایل‌های اصلی و `instrumentation.ts` پروژه واقعی را وارد build کند.

تنظیمات پیشنهادی:

| تنظیم | مقدار |
|---|---|
| Framework Preset | Next.js |
| Root Directory | `demo-preview` |
| Install Command | `npm ci` |
| Build Command | `npm run build` |
| Output | پیش‌فرض Next.js / `.next` |
| Environment Variables | هیچ‌کدام لازم نیست |

Node.js 22 توصیه می‌شود؛ `engines` در `package.json` حداقل Node 20 را مشخص کرده است.

### ۲. انتشار از داشبورد

1. در Vercel یک پروژه جدید بسازید و repository را import کنید.
2. Root Directory را `demo-preview` انتخاب کنید.
3. Framework را Next.js بگذارید و Build را اجرا کنید.
4. بعد از deployment، آدرس `.vercel.app` را باز کنید و `/api/health` را تست کنید؛ پاسخ باید `demo: true` و `database: none` باشد.

### ۳. انتشار از CLI (اختیاری)

```bash
cd demo-preview
npx vercel
```

ورود/احراز هویت Vercel توسط خود کاربر و ابزار رسمی انجام می‌شود؛ هیچ توکن یا رمز Vercel در فایل‌های Demo وجود ندارد.

### ۴. تست پس از انتشار

- `/` و `/festivals` را در موبایل و دسکتاپ باز کنید.
- با حساب `09120000004 / user123` وارد `/dashboard` شوید.
- با حساب `09120000001 / admin123` پنل `/admin` را بررسی کنید.
- فرم ارسال اثر و فرم داوری را با داده ساختگی آزمایش کنید.
- Console مرورگر را بررسی کنید و از عدم خطای runtime مطمئن شوید.

## محدودیت‌های مهم serverless

ذخیره‌سازی Demo در حافظه است و هیچ دیتابیس خارجی ندارد. بنابراین:

- restart/redeploy باعث از بین رفتن تغییرات می‌شود.
- ممکن است function instanceهای مختلف حافظه یکسانی نداشته باشند؛ تغییرات فرم‌ها در Demo آنلاین ممکن است بین درخواست‌ها پایدار نباشند.
- این رفتار برای نمایش اولیه و sign-off قابل قبول است، اما برای demo با داده پایدار باید بعداً یک راهکار مستقل و بدون اطلاعات production انتخاب شود.
- کوکی Demo برای محیط آزمایشی است؛ قبل از هر استفاده واقعی، secure-cookie و امنیت احراز هویت را فعال/بازطراحی کنید.

## PostgreSQL آزمایشی

برای اجرای فعلی Demo **نیازی به PostgreSQL نیست** و هیچ تنظیم دیتابیسی در Vercel اضافه نکنید. اگر در آینده واقعاً به دیتابیس آزمایشی نیاز شد، باید یک پایگاه‌داده کاملاً جدا با نام و اعتبار مستقل بسازید، هرگز از دیتابیس/validation URL پروژه اصلی استفاده نکنید و وابستگی‌ها و migrationهای Demo را جدا نگه دارید.
