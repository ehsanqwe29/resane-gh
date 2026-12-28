import { and, asc, count, desc, eq, ne } from "drizzle-orm";
import Link from "next/link";
import { db } from "@/db";
import { festivals, provinces, submissions, users } from "@/db/schema";
import { DataTable } from "@/components/data-table";
import { Empty, Pager, PageTitle, StatusBadge } from "@/components/ui";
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
    <select name={name} defaultValue={q[name] ?? ""} className="input w-full sm:w-auto" aria-label={label}>
      <option value="">{label}: همه</option>
      {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
    </select>
  );
  const { page: _page, ...filters } = q;
  const rows = items.map((r) => ({
    id: r.s.id,
    title: r.s.title,
    author: r.author,
    festival: r.festival,
    province: r.province,
    status: r.s.status,
    score: r.s.finalScore ?? "—",
  }));
  return (
    <div>
      <PageTitle title="آثار ارسال‌شده" />
      <form className="mb-4 grid grid-cols-1 gap-2 sm:flex sm:flex-wrap">
        {select("festival", "جشنواره", festivalRows.map((f) => [f.id, f.title]))}
        {select("status", "وضعیت", STATUSES.filter((s) => s !== "draft").map((s) => [s, STATUS_LABELS[s]]))}
        {select("province", "استان", provinceRows.map((p) => [p.id, p.name]))}
        <button className="btn-ghost w-full sm:w-auto">اعمال</button>
      </form>
      <DataTable
        columns={[
          {
            key: "title",
            label: "عنوان",
            primary: true,
            render: (row) => <Link className="font-semibold text-teal" href={`/admin/submissions/${row.id}`}>{row.title}</Link>,
          },
          { key: "author", label: "صاحب اثر" },
          { key: "festival", label: "جشنواره" },
          { key: "province", label: "استان" },
          { key: "status", label: "وضعیت", render: (row) => <StatusBadge status={row.status} /> },
          { key: "score", label: "امتیاز" },
        ]}
        rows={rows}
        empty={<Empty className="py-8 text-center text-sm text-ink/50">اثری پیدا نشد.</Empty>}
      />
      <Pager page={page} total={n} size={25} query={filters as Record<string, string>} />
    </div>
  );
}
