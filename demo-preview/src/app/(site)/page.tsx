import Link from "next/link";
import { FestivalCard, NewsCard } from "@/components/cards";
import { Slider } from "@/components/slider";
import { Ticker } from "@/components/ticker";
import { Empty } from "@/components/ui";
import { activeAnnouncements, publishedFestivals, publishedNews, store } from "@/lib/fake-data";
import { formatDate } from "@/lib/normalize";
import { getSettings } from "@/lib/settings";

function SectionHead({ title, href }: { title: string; href?: string }) {
  return (
    <div className="mb-5 flex items-center justify-between gap-3">
      <h2 className="border-s-4 border-saffron ps-3 text-xl font-extrabold sm:text-2xl">{title}</h2>
      {href && <Link href={href} className="text-sm font-semibold text-teal hover:underline">مشاهده همه</Link>}
    </div>
  );
}

const STEPS = [
  ["ثبت‌نام", "با شماره موبایل حساب کاربری بسازید (نمایشی)."],
  ["ارسال اثر", "بخش جشنواره را انتخاب و فایل‌های نمونه را آزمایش کنید."],
  ["بررسی دبیرخانه", "وضعیت اثر و درخواست‌های اصلاح را پیگیری کنید."],
  ["داوری", "فرم داوری نمایشی را با حساب داور آزمایش کنید."],
];

export default function Home() {
  const settings = getSettings();
  const ticker = settings.tickerEnabled
    ? activeAnnouncements().filter((a) => a.showInTicker).map((a) => ({ id: a.id, title: a.title, linkUrl: a.linkUrl }))
    : [];
  const latest = publishedNews().slice(0, 3);
  const festivals = publishedFestivals().filter((f) => f.status === "published").slice(0, 3);
  const notices = activeAnnouncements().slice(0, 4);
  const featured = publishedNews().filter((n) => n.featured);
  const works = store().submissions.filter((s) => s.status !== "draft" && s.status !== "withdrawn");
  const stats = [
    ["اثر ارسال‌شده", works.length],
    ["شرکت‌کننده", new Set(works.map((s) => s.userId)).size],
    ["استان", new Set(works.map((s) => s.province)).size],
  ] as const;

  return (
    <>
      <Ticker items={ticker} seconds={settings.tickerSeconds} />
      <section className="relative overflow-hidden bg-ink text-white">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/hero.jpg" alt="" className="absolute inset-0 h-full w-full object-cover opacity-70" />
        <div className="absolute inset-0 bg-gradient-to-l from-ink via-ink/70 to-transparent max-sm:bg-ink/60 max-sm:bg-none" />
        <div className="container-x relative py-16 sm:py-28">
          <p className="mb-3 text-sm font-semibold text-saffron">{settings.tagline} · نسخه نمایشی</p>
          <h1 className="max-w-2xl text-3xl font-black leading-tight sm:text-5xl sm:leading-tight">{settings.heroTitle}</h1>
          <p className="mt-5 max-w-xl leading-8 text-white/80">{settings.heroText}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/dashboard" className="btn-accent px-6 py-3">ارسال اثر</Link>
            <Link href="/festivals" className="btn border border-white/30 bg-white/10 px-6 py-3 hover:bg-white/20">مشاهده فراخوان‌ها</Link>
          </div>
        </div>
      </section>

      <div className="container-x space-y-16 pt-10">
        <dl className="grid grid-cols-3 gap-3 text-center">
          {stats.map(([label, n]) => (
            <div key={label} className="card">
              <dd className="text-2xl font-black text-teal sm:text-4xl">{n.toLocaleString("fa-IR")}</dd>
              <dt className="text-xs text-ink/60 sm:text-sm">{label}</dt>
            </div>
          ))}
        </dl>

        <section>
          <SectionHead title="اخبار ویژه" />
          {featured.length ? (
            <Slider seconds={settings.sliderSeconds} slides={featured.map((f, i) => ({ id: f.id, slug: f.slug, title: f.title, summary: f.summary, date: formatDate(f.publishedAt), image: i === 0 ? "/images/hero.jpg" : null }))} />
          ) : <Empty>هنوز خبر ویژه‌ای منتشر نشده است.</Empty>}
        </section>

        <section>
          <SectionHead title="فراخوان‌های جشنواره" href="/festivals" />
          {festivals.length ? <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{festivals.map((f) => <FestivalCard key={f.id} f={f} />)}</div> : <Empty>در حال حاضر فراخوان فعالی وجود ندارد.</Empty>}
        </section>

        <section>
          <SectionHead title="مسیر شرکت در جشنواره" />
          <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map(([title, text], i) => (
              <li key={title} className="card">
                <span className="mb-3 grid size-10 place-items-center rounded-full bg-ink font-bold text-saffron">{(i + 1).toLocaleString("fa-IR")}</span>
                <h3 className="font-bold">{title}</h3>
                <p className="mt-1 text-sm leading-7 text-ink/70">{text}</p>
              </li>
            ))}
          </ol>
        </section>

        <div className="grid gap-10 lg:grid-cols-[2fr_1fr]">
          <section className="min-w-0">
            <SectionHead title="تازه‌ترین اخبار" href="/news" />
            {latest.length ? <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{latest.map((n) => <NewsCard key={n.id} item={n} />)}</div> : <Empty>خبری منتشر نشده است.</Empty>}
          </section>
          <section>
            <SectionHead title="اطلاعیه‌ها" href="/announcements" />
            {notices.length ? (
              <ul className="card divide-y divide-ink/10">
                {notices.map((a) => (
                  <li key={a.id} className="py-3 first:pt-0 last:pb-0">
                    <Link href={`/announcements#a-${a.id}`} className="font-semibold hover:text-teal">{a.title}</Link>
                    <p className="mt-1 text-xs text-ink/50">{formatDate(a.createdAt)}</p>
                  </li>
                ))}
              </ul>
            ) : <Empty>اطلاعیه‌ای وجود ندارد.</Empty>}
          </section>
        </div>
      </div>
    </>
  );
}
