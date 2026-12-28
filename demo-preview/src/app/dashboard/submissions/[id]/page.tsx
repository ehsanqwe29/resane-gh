import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionButton, ApiForm } from "@/components/forms";
import { FileList, PageTitle, Paragraphs, StatusBadge } from "@/components/ui";
import { requirePage } from "@/lib/auth";
import { ASSIGNMENTS, categoryTitle, festivalTitle, submissionById } from "@/lib/fake-data";
import { formatDate, formatDateTime } from "@/lib/normalize";
import { OWNER_EDITABLE } from "@/lib/workflow";

export default async function SubmissionPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requirePage();
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const s = submissionById(id);
  if (!s || s.userId !== user.id) notFound();
  const editable = OWNER_EDITABLE.includes(s.status);
  const feedback = ASSIGNMENTS.filter((a) => a.submissionId === id && a.feedback).map((a) => a.feedback);
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageTitle title={s.title}><StatusBadge status={s.status} /></PageTitle>
      <p className="text-sm text-ink/60">{festivalTitle(s.festivalId)} — {categoryTitle(s.categoryId)}</p>
      <p className="text-xs text-ink/50">این اثر و فایل‌های آن کاملاً ساختگی هستند.</p>

      {editable ? (
        <section className="card">
          <ApiForm
            endpoint={`/api/submissions/${id}`}
            method="PATCH"
            submitLabel="ذخیره تغییرات نمایشی"
            row={{ title: s.title, description: s.description }}
            fields={[{ name: "title", label: "عنوان" }, { name: "description", label: "توضیحات", type: "textarea" }]}
          />
        </section>
      ) : <section className="card"><Paragraphs text={s.description || "بدون توضیح"} /></section>}

      <section className="card space-y-4">
        <h2 className="font-bold">فایل‌ها ({s.files.length.toLocaleString("fa-IR")} فایل ساختگی)</h2>
        <FileList files={s.files} />
        {editable && <p className="text-xs text-ink/60">برای آزمایش فرم، از صفحه «ارسال اثر جدید» فایل نمونه انتخاب کنید؛ آپلود واقعی فعال نیست.</p>}
      </section>

      <div className="flex flex-wrap gap-3">
        {editable && <ActionButton endpoint={`/api/submissions/${id}/transition`} body={{ to: "submitted" }} className="btn-accent" confirm>ارسال برای بررسی (نمایشی)</ActionButton>}
        {["draft", "submitted", "needs_revision"].includes(s.status) && <ActionButton endpoint={`/api/submissions/${id}/transition`} body={{ to: "withdrawn" }} confirm>انصراف از شرکت (نمایشی)</ActionButton>}
        {s.status === "draft" && <ActionButton endpoint={`/api/submissions/${id}`} method="DELETE" confirm className="btn-danger">حذف پیش‌نویس نمایشی</ActionButton>}
      </div>

      {feedback.length > 0 && <section className="card"><h2 className="mb-2 font-bold">بازخورد داوران (نمایشی)</h2><ul className="list-inside list-disc space-y-2 text-sm">{feedback.map((f, i) => <li key={i}>{f}</li>)}</ul></section>}

      <section className="card">
        <h2 className="mb-3 font-bold">تاریخچه وضعیت (نمایشی)</h2>
        <ol className="space-y-3 text-sm">
          <li className="flex flex-wrap items-center gap-2"><StatusBadge status="draft" /><span className="text-xs text-ink/50">{formatDate(s.createdAt)}</span><span>— ایجاد پیش‌نویس</span></li>
          {s.submittedAt && <li className="flex flex-wrap items-center gap-2"><StatusBadge status="submitted" /><span className="text-xs text-ink/50">{formatDateTime(s.submittedAt)}</span><span>— ارسال برای بررسی</span></li>}
          <li className="flex flex-wrap items-center gap-2"><StatusBadge status={s.status} /><span className="text-xs text-ink/50">وضعیت فعلی</span></li>
        </ol>
      </section>
      <Link href="/dashboard" className="text-sm font-semibold text-teal hover:underline">← بازگشت به آثار من</Link>
    </div>
  );
}
