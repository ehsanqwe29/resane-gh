import { and, asc, eq } from "drizzle-orm";
import Link from "next/link";
import { db } from "@/db";
import { sitePages } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { ActionButton } from "./forms";

export async function SiteHeader() {
  const [user, settings, pages] = await Promise.all([
    getCurrentUser(),
    getSettings(),
    db
      .select({ slug: sitePages.slug, title: sitePages.title })
      .from(sitePages)
      .where(and(eq(sitePages.isPublished, true), eq(sitePages.showInMenu, true)))
      .orderBy(asc(sitePages.sortOrder))
      .limit(5),
  ]);
  const links: [string, string][] = [
    ["/", "خانه"],
    ["/festivals", "جشنواره‌ها"],
    ["/news", "اخبار"],
    ["/announcements", "اطلاعیه‌ها"],
    ...pages.map((p): [string, string] => [`/pages/${p.slug}`, p.title]),
  ];
  const panels: [string, string][] = [];
  if (user?.permissions.has("admin.access")) panels.push(["/admin", "پنل مدیریت"]);
  if (user?.permissions.has("evaluation.submit")) panels.push(["/jury", "پنل داوری"]);
  if (user) panels.push(["/dashboard", "آثار من"]);

  const account = user ? (
    <>
      {panels.map(([href, label]) => (
        <Link key={href} href={href} className="btn-ghost">{label}</Link>
      ))}
      <ActionButton endpoint="/api/auth/logout">خروج</ActionButton>
    </>
  ) : (
    <>
      <Link href="/login" className="btn-ghost">ورود</Link>
      <Link href="/register" className="btn-accent">ثبت‌نام</Link>
    </>
  );

  return (
    <header className="relative z-20 border-b border-ink/10 bg-white">
      <div className="container-x flex items-center justify-between gap-3 py-3">
        <Link href="/" className="flex min-w-0 items-center gap-2 font-extrabold">
          <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-xl bg-ink text-saffron">✦</span>
          <span className="truncate">{settings.siteName}</span>
        </Link>
        <nav className="hidden items-center gap-5 text-sm font-medium lg:flex" aria-label="اصلی">
          {links.map(([href, label]) => <Link key={href} href={href} className="hover:text-teal">{label}</Link>)}
        </nav>
        <div className="hidden items-center gap-2 lg:flex">{account}</div>
        <details className="lg:hidden">
          <summary className="btn-ghost list-none" aria-label="منو">☰</summary>
          <div className="absolute inset-x-0 top-full border-b border-ink/10 bg-white p-4 shadow-lg">
            <nav className="grid gap-3 text-sm font-medium" aria-label="موبایل">
              {links.map(([href, label]) => <a key={href} href={href}>{label}</a>)}
            </nav>
            <div className="mt-4 flex flex-wrap gap-2">{account}</div>
          </div>
        </details>
      </div>
    </header>
  );
}

export async function SiteFooter() {
  const s = await getSettings();
  return (
    <footer className="mt-16 bg-ink text-white/80">
      <div className="container-x grid gap-8 py-10 text-sm sm:grid-cols-3">
        <div>
          <p className="mb-2 text-lg font-bold text-white">{s.siteName}</p>
          <p className="leading-7">{s.tagline}</p>
        </div>
        <nav className="grid content-start gap-2" aria-label="پانویس">
          <Link href="/festivals">جشنواره‌ها</Link>
          <Link href="/news">اخبار</Link>
          <Link href="/announcements">اطلاعیه‌ها</Link>
          <Link href="/dashboard">ارسال اثر</Link>
        </nav>
        <div className="space-y-2">
          {s.contactPhone && <p>تلفن: <span dir="ltr">{s.contactPhone}</span></p>}
          {s.contactEmail && <p>ایمیل: <a href={`mailto:${s.contactEmail}`} dir="ltr">{s.contactEmail}</a></p>}
          {s.address && <p>{s.address}</p>}
        </div>
      </div>
      <p className="border-t border-white/10 py-4 text-center text-xs">{s.footerText}</p>
    </footer>
  );
}
