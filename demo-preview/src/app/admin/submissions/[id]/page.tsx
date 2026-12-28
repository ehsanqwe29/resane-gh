import { notFound } from "next/navigation";
import { ApiForm } from "@/components/forms";
import { FileList, PageTitle, Paragraphs, StatusBadge } from "@/components/ui";
import { requirePage } from "@/lib/auth";
import { ASSIGNMENTS, categoryTitle, festivalTitle, submissionById, userName } from "@/lib/fake-data";
import { formatDateTime } from "@/lib/normalize";
import { ALLOWED_TRANSITIONS, STATUS_LABELS } from "@/lib/workflow";

export default async function AdminSubmission({ params }: { params: Promise<{ id: string }> }) {
  const user = await requirePage("submission.review");
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const s = submissionById(id);
  if (!s) notFound();
  const own = s.userId === user.id;
  const transitions = ALLOWED_TRANSITIONS[s.status];
  const assignments = ASSIGNMENTS.filter((a) => a.submissionId === id);
  return (
    <div className="space-y-5">
      <PageTitle title={s.title}><StatusBadge status={s.status} /></PageTitle>
      <section className="card space-y-2 text-sm">
        <p>صاحب اثر: {userName(s.userId)} <span dir="ltr">({s.id})</span></p>
        <p>{festivalTitle(s.festivalId)} · {categoryTitle(s.categoryId)} · {s.province} / {s.county}</p>
        <p>ارسال: {formatDateTime(s.submittedAt)} · امتیاز نهایی: <b>{s.finalScore ?? "—"}</b></p>
        <Paragraphs text={s.description || "بدون توضیح"} />
      </section>
      <section className="card"><FileList files={s.files} /></section>
      <section className="card">
        <h2 className="mb-3 font-bold">تغییر وضعیت نمایشی</h2>
        {own ? <p className="text-sm text-rose-700">تعارض منافع: این اثر متعلق به شماست.</p> : transitions.length ? (
          <ApiForm endpoint={`/api/submissions/${id}`} method="PATCH" submitLabel="تغییر وضعیت (نمایشی)" fields={[{ name: "status", label: "وضعیت جدید", type: "select", options: transitions.map((v) => ({ value: v, label: STATUS_LABELS[v] })) }]} />
        ) : <p className="text-sm text-ink/50">انتقال دیگری برای این وضعیت مجاز نیست.</p>}
      </section>
      <section className="card">
        <h2 className="mb-3 font-bold">ارجاع‌های داوری (نمایشی)</h2>
        {assignments.length ? <ul className="space-y-2 text-sm">{assignments.map((a) => <li key={a.id} className="rounded-lg border border-ink/10 p-3">{a.submissionTitle} · {a.status === "completed" ? "ثبت‌شده" : "در انتظار"} · امتیاز: {a.score ?? "—"}</li>)}</ul> : <p className="text-sm text-ink/50">داوری تعیین نشده است.</p>}
      </section>
    </div>
  );
}
