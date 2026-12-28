import { and, asc, count, desc, eq, ne } from "drizzle-orm";
import Link from "next/link";
import { db } from "@/db";
import { festivals, provinces, submissions, users } from "@/db/schema";
import { Pager, PageTitle, StatusBadge } from "@/components/ui";
import { requirePage } from "@/lib/auth";
import { STATUSES, STATUS_LABELS } from "@/lib/workflow";

export default async function AdminSubmissions({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; province?: string; festival?: string; page?: string }>;
}) {
  await requirePage("submission.review");
  const q = await searchParams;
  const page = Math.max(Number(q.page) || 1, 1);
  const where = and(
    ne(submissions.status, "draft"),
    q.status && (STATUSES as readonly string[]).includes(q.status) ? eq(submissions.status, q.status) : undefined,
    Number(q.province) > 0 ? eq(submissions.provinceId, Number(q.province)) : undefined,
    Number(q.festival) > 0 ? eq(submissions.festivalId, Number(q.festival)) : undefined,
  );
  const [items, [{ n }], provinceRows, festivalRows] = await Promise.all([
    db
      .select({ s: submissions, author: users.fullName, province: provinces.name, festival: festivals.title })
      .from(submissions)
      .innerJoin(users, eq(users.id, submissions.userId))
      .innerJoin(provinces, eq(provinces.id, submissions.provinceId))
      .innerJoin(festivals, eq(festivals.id, submissions.festivalId))
      .where(where)
      .orderBy(desc(submissions.id))
      .limit(25)
      .offset((page - 1) * 25),
    db.select({ n: count() }).from(submissions).where(where),
    db.select().from(provinces).orderBy(asc(provinces.name)),
    db.select().from(festivals).orderBy(desc(festivals.id)),
  ]);
  const select = (name: "status" | "province" | "festival", label: string, options: [string | number, string][]) => (
    <select name={name} defaultValue={q[name] ?? ""} className="input w-auto" aria-label={label}>
      <option value="">{label}: همه</option>
      {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
    </select>
  );
  const { page: _page, ...filters } = q;
  return (
    <div>
      <PageTitle title="آثار ارسال‌شده" />
      <form className="mb-4 flex flex-wrap gap-2">
        {select("festival", "جشنواره", festivalRows.map((f) => [f.id, f.title]))}
        {select("status", "وضعیت", STATUSES.filter((s) => s !== "draft").map((s) => [s, STATUS_LABELS[s]]))}
        {select("province", "استان", provinceRows.map((p) => [p.id, p.name]))}
        <button className="btn-ghost">اعمال</button>
      </form>
      <div className="table-wrap">
        <table className="table">
          <thead><tr><th>عنوان</th><th>صاحب اثر</th><th>جشنواره</th><th>استان</th><th>وضعیت</th><th>امتیاز</th></tr></thead>
          <tbody>
            {items.map((r) => (
              <tr key={r.s.id}>
                <td><Link className="font-semibold text-teal" href={`/admin/submissions/${r.s.id}`}>{r.s.title}</Link></td>
                <td>{r.author}</td>
                <td>{r.festival}</td>
                <td>{r.province}</td>
                <td><StatusBadge status={r.s.status} /></td>
                <td>{r.s.finalScore ?? "—"}</td>
              </tr>
            ))}
            {!items.length && <tr><td colSpan={6} className="py-8 text-center text-ink/50">اثری پیدا نشد.</td></tr>}
          </tbody>
        </table>
      </div>
      <Pager page={page} total={n} size={25} query={filters as Record<string, string>} />
    </div>
  );
}
