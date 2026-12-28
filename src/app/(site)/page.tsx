import { count, desc, eq, ne, and, countDistinct } from "drizzle-orm";
import Link from "next/link";
import { db } from "@/db";
import { festivals, news, submissions } from "@/db/schema";
import { FestivalCard, NewsCard } from "@/components/cards";
import { Slider } from "@/components/slider";
import { Ticker } from "@/components/ticker";
import { Empty } from "@/components/ui";
import { getAnnouncements, getFeatured, publishedNews } from "@/lib/content";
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
  ["ثبت‌نام", "با شماره موبایل حساب کاربری بسازید."],
  ["ارسال اثر", "بخش جشنواره را انتخاب و فایل‌ها را بارگذاری کنید."],
  ["بررسی دبیرخانه", "وضعیت اثر و درخواست‌های اصلاح را پیگیری کنید."],
  ["داوری", "داوران بدون دیدن نام شما آثار را ارزیابی می‌کنند."],
];

export default async function Home() {
  const settings = await getSettings();
  const [featured, ticker, latest, active, notices, [stats]] = await Promise.all([
    getFeatured(),
    settings.tickerEnabled ? getAnnouncements(true, 20) : Promise.resolve([]),
    db.select().from(news).where(publishedNews()).orderBy(desc(news.publishedAt)).limit(3),
    db.select().from(festivals).where(eq(festivals.status, "published")).orderBy(desc(festivals.submissionEnd)).limit(3),
    getAnnouncements(false, 4),
    db
      .select({ works: count(), provinces: countDistinct(submissions.provinceId), people: countDistinct(submissions.userId) })
      .from(submissions)
      .where(and(ne(submissions.status, "draft"), ne(submissions.status, "withdrawn"))),
  ]);

  return (
    <>
      <Ticker items={ticker} seconds={settings.tickerSeconds} />

      <section className="relative overflow-hidden bg-ink text-white">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/hero.jpg" alt="" className="absolute inset-0 h-full w-full object-cover opacity-70" />
        <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/70 to-ink/20 sm:bg-gradient-to-l sm:from-ink sm:via-ink/70 sm:to-transparent" />
        <div className="container-x relative py-12 sm:py-20 lg:py-28">
          <p className="mb-3 text-sm font-semibold text-saffron">{settings.tagline}</p>
          <h1 className="max-w-2xl text-2xl font-black leading-[1.5] sm:text-4xl sm:leading-tight lg:text-5xl">{settings.heroTitle}</h1>
          <p className="mt-4 max-w-xl text-sm leading-7 text-white/80 sm:mt-5 sm:text-base sm:leading-8">{settings.heroText}</p>
          <div className="mt-6 grid grid-cols-1 gap-3 sm:mt-8 sm:flex sm:flex-wrap">
            <Link href="/dashboard" className="btn-accent w-full justify-center px-6 py-3 sm:w-auto">ارسال اثر</Link>
            <Link href="/festivals" className="btn w-full justify-center border border-white/30 bg-white/10 px-6 py-3 hover:bg-white/20 sm:w-auto">مشاهده فراخوان‌ها</Link>
          </div>
        </div>
      </section>

      <div className="container-x space-y-16 pt-10">
        {stats.works > 0 && (
          <dl className="grid grid-cols-3 gap-2 text-center sm:gap-3">
            {[["اثر ارسال‌شده", stats.works], ["شرکت‌کننده", stats.people], ["استان", stats.provinces]].map(([label, n]) => (
              <div key={label} className="card">
                <dd className="text-lg font-black text-teal sm:text-2xl lg:text-4xl">{Number(n).toLocaleString("fa-IR")}</dd>
                <dt className="text-[10px] text-ink/60 sm:text-xs lg:text-sm">{label}</dt>
              </div>
            ))}
          </dl>
        )}

        <section>
          <SectionHead title="اخبار ویژه" />
          {featured.length ? (
            <Slider
              seconds={settings.sliderSeconds}
              slides={featured.map((f) => ({ ...f, date: formatDate(f.publishedAt) }))}
            />
          ) : (
            <Empty>هنوز خبر ویژه‌ای منتشر نشده است.</Empty>
          )}
        </section>

        <section>
          <SectionHead title="فراخوان‌های جشنواره" href="/festivals" />
          {active.length ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{active.map((f) => <FestivalCard key={f.id} f={f} />)}</div>
          ) : (
            <Empty>در حال حاضر فراخوان فعالی وجود ندارد.</Empty>
          )}
        </section>

        <section>
          <SectionHead title="مسیر شرکت در جشنواره" />
          <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map(([title, text], i) => (
              <li key={title} className="card">
                <span className="mb-3 grid size-10 place-items-center rounded-full bg-ink font-bold text-saffron">
                  {(i + 1).toLocaleString("fa-IR")}
                </span>
                <h3 className="font-bold">{title}</h3>
                <p className="mt-1 text-sm leading-7 text-ink/70">{text}</p>
              </li>
            ))}
          </ol>
        </section>

        <div className="grid gap-10 lg:grid-cols-[2fr_1fr]">
          <section className="min-w-0">
            <SectionHead title="تازه‌ترین اخبار" href="/news" />
            {latest.length ? (
              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{latest.map((n) => <NewsCard key={n.id} item={n} />)}</div>
            ) : (
              <Empty>خبری منتشر نشده است.</Empty>
            )}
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
            ) : (
              <Empty>اطلاعیه‌ای وجود ندارد.</Empty>
            )}
          </section>
        </div>
      </div>
    </>
  );
}
