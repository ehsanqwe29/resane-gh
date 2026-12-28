import Link from "next/link";
import { Pager, PageTitle, StatusBadge } from "@/components/ui";
import { requirePage } from "@/lib/auth";
import { festivalTitle, store, userName } from "@/lib/fake-data";
import { STATUSES, STATUS_LABELS, type SubmissionStatus } from "@/lib/workflow";

export default async function AdminSubmissions({ searchParams }: { searchParams: Promise<{ status?: string; province?: string; festival?: string; page?: string }> }) {
  await requirePage("submission.review");
  const q = await searchParams;
  const page = Math.max(Number(q.page) || 1, 1);
  let items = store().submissions.filter((s) => s.status !== "draft");
  if (q.status && (STATUSES as readonly string[]).includes(q.status)) items = items.filter((s) => s.status === q.status);
  if (q.province) items = items.filter((s) => s.province === q.province);
  if (q.festival) items = items.filter((s) => String(s.festivalId) === q.festival);
  const total = items.length;
  items = items.slice((page - 1) * 25, page * 25);
  const select = (name: "status" | "province" | "festival", label: string, options: [string, string][]) => (
    <select name={name} defaultValue={q[name] ?? ""} className="input w-auto" aria-label={label}>
      <option value="">{label}: همه</option>{options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
    </select>
  );
  const provinces = [...new Set(store().submissions.map((s) => s.province))];
  const festivals = store().festivals.map((f) => [String(f.id), f.title] as [string, string]);
  return (
    <div>
      <PageTitle title="آثار ارسال‌شده (نمایشی)" />
      <form className="mb-4 flex flex-wrap gap-2">
        {select("festival", "جشنواره", festivals)}
        {select("status", "وضعیت", STATUSES.filter((s) => s !== "draft").map((s) => [s, STATUS_LABELS[s]]))}
        {select("province", "استان", provinces.map((p) => [p, p]))}
        <button className="btn-ghost">اعمال</button>
      </form>
      <div className="table-wrap"><table className="table"><thead><tr><th>عنوان</th><th>صاحب اثر</th><th>جشنواره</th><th>استان</th><th>وضعیت</th><th>امتیاز</th></tr></thead><tbody>
        {items.map((s) => <tr key={s.id}><td><Link className="font-semibold text-teal" href={`/admin/submissions/${s.id}`}>{s.title}</Link></td><td>{userName(s.userId)}</td><td>{festivalTitle(s.festivalId)}</td><td>{s.province}</td><td><StatusBadge status={s.status} /></td><td>{s.finalScore ?? "—"}</td></tr>)}
        {!items.length && <tr><td colSpan={6} className="py-8 text-center text-ink/50">اثری پیدا نشد.</td></tr>}
      </tbody></table></div>
      <Pager page={page} total={total} size={25} query={{ ...(q.status ? { status: q.status } : {}), ...(q.province ? { province: q.province } : {}), ...(q.festival ? { festival: q.festival } : {}) }} />
    </div>
  );
}
