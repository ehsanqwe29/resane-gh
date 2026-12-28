import { count, desc, eq, ne } from "drizzle-orm";
import { db } from "@/db";
import { judgeAssignments, provinces, submissions, users } from "@/db/schema";
import { PageTitle, StatusBadge } from "@/components/ui";
import { requirePage } from "@/lib/auth";
import { smsConfig } from "@/lib/sms";

export default async function AdminHome() {
  await requirePage("admin.access");
  const [[u], [s], [pending], byStatus, byProvince] = await Promise.all([
    db.select({ n: count() }).from(users),
    db.select({ n: count() }).from(submissions).where(ne(submissions.status, "draft")),
    db.select({ n: count() }).from(judgeAssignments).where(eq(judgeAssignments.status, "assigned")),
    db.select({ status: submissions.status, n: count() }).from(submissions).groupBy(submissions.status),
    db
      .select({ name: provinces.name, n: count() })
      .from(submissions)
      .innerJoin(provinces, eq(provinces.id, submissions.provinceId))
      .where(ne(submissions.status, "draft"))
      .groupBy(provinces.name)
      .orderBy(desc(count()))
      .limit(10),
  ]);
  return (
    <div className="space-y-6">
      <PageTitle title="نمای کلی" />
      {!smsConfig() && (
        <p role="alert" className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm">
          سرویس پیامک پیکربندی نشده است: ورود با کد، تأیید موبایل و بازیابی گذرواژه غیرفعال‌اند.
          متغیرهای SMS_PROVIDER، SMS_API_KEY و SMS_TEMPLATE را تنظیم کنید.
        </p>
      )}
      <div className="grid gap-2 sm:grid-cols-3 sm:gap-3">
        {[["کاربران", u.n], ["آثار ارسال‌شده", s.n], ["داوری‌های در انتظار", pending.n]].map(([label, n]) => (
          <div key={label} className="card">
            <p className="text-xl font-black text-teal sm:text-3xl">{Number(n).toLocaleString("fa-IR")}</p>
            <p className="text-xs text-ink/60 sm:text-sm">{label}</p>
          </div>
        ))}
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <section className="card">
          <h2 className="mb-3 font-bold">آثار بر اساس وضعیت</h2>
          <ul className="space-y-2">
            {byStatus.map((r) => (
              <li key={r.status} className="flex justify-between"><StatusBadge status={r.status} />{r.n.toLocaleString("fa-IR")}</li>
            ))}
            {!byStatus.length && <li className="text-sm text-ink/50">هنوز اثری ثبت نشده است.</li>}
          </ul>
        </section>
        <section className="card">
          <h2 className="mb-3 font-bold">استان‌های پرمشارکت</h2>
          <ul className="space-y-1 text-sm">
            {byProvince.map((r) => <li key={r.name} className="flex justify-between">{r.name}<span>{r.n.toLocaleString("fa-IR")}</span></li>)}
            {!byProvince.length && <li className="text-ink/50">داده‌ای وجود ندارد.</li>}
          </ul>
        </section>
      </div>
    </div>
  );
}
