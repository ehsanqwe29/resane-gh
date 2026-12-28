import { PageTitle, StatusBadge } from "@/components/ui";
import { requirePage } from "@/lib/auth";
import { adminStats } from "@/lib/fake-data";

export default async function AdminHome() {
  await requirePage("admin.access");
  const stats = adminStats();
  return (
    <div className="space-y-6">
      <PageTitle title="نمای کلی پنل مدیریت" />
      <p role="alert" className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm">
        این پنل با داده‌های کاملاً ساختگی کار می‌کند. پیامک، ایمیل، آپلود واقعی و اتصال به PostgreSQL در Demo فعال نیستند.
      </p>
      <div className="grid gap-3 sm:grid-cols-3">
        {[["کاربران ساختگی", stats.users], ["آثار ساختگی", stats.submissions], ["فراخوان‌ها", stats.festivals]].map(([label, n]) => (
          <div key={label} className="card"><p className="text-3xl font-black text-teal">{Number(n).toLocaleString("fa-IR")}</p><p className="text-sm text-ink/60">{label}</p></div>
        ))}
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <section className="card">
          <h2 className="mb-3 font-bold">آثار بر اساس وضعیت</h2>
          <ul className="space-y-2">
            {Object.entries(stats.byStatus).map(([status, n]) => <li key={status} className="flex justify-between"><StatusBadge status={status} />{n.toLocaleString("fa-IR")}</li>)}
            {!Object.keys(stats.byStatus).length && <li className="text-sm text-ink/50">هنوز اثری ثبت نشده است.</li>}
          </ul>
        </section>
        <section className="card">
          <h2 className="mb-3 font-bold">استان‌های پرمشارکت</h2>
          <ul className="space-y-1 text-sm">
            {Object.entries(stats.byProvince).map(([name, n]) => <li key={name} className="flex justify-between">{name}<span>{n.toLocaleString("fa-IR")}</span></li>)}
            {!Object.keys(stats.byProvince).length && <li className="text-ink/50">داده‌ای وجود ندارد.</li>}
          </ul>
        </section>
      </div>
    </div>
  );
}
