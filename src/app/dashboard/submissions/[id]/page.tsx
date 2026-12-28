import { and, asc, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { db } from "@/db";
import {
  evaluations,
  festivalCategories,
  festivals,
  judgeAssignments,
  mediaFiles,
  submissions,
  submissionStatusHistory,
} from "@/db/schema";
import { ActionButton, ApiForm } from "@/components/forms";
import { FileList, PageTitle, Paragraphs, StatusBadge } from "@/components/ui";
import { Uploader } from "@/components/uploader";
import { requirePage } from "@/lib/auth";
import { FILE_TYPES } from "@/lib/filetypes";
import { formatDate } from "@/lib/normalize";
import { OWNER_EDITABLE } from "@/lib/workflow";

export default async function SubmissionPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requirePage();
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const [row] = await db
    .select({ s: submissions, festival: festivals.title, category: festivalCategories })
    .from(submissions)
    .innerJoin(festivals, eq(festivals.id, submissions.festivalId))
    .innerJoin(festivalCategories, eq(festivalCategories.id, submissions.categoryId))
    .where(and(eq(submissions.id, id), eq(submissions.userId, user.id)));
  if (!row) notFound();
  const { s, category } = row;
  const [files, history] = await Promise.all([
    db.select().from(mediaFiles).where(eq(mediaFiles.submissionId, id)).orderBy(asc(mediaFiles.createdAt)),
    db.select().from(submissionStatusHistory).where(eq(submissionStatusHistory.submissionId, id)).orderBy(asc(submissionStatusHistory.id)),
  ]);
  const feedback = ["judged", "awarded", "rejected"].includes(s.status)
    ? (
        await db
          .select({ text: evaluations.feedback })
          .from(evaluations)
          .innerJoin(judgeAssignments, eq(judgeAssignments.id, evaluations.assignmentId))
          .where(and(eq(judgeAssignments.submissionId, id), eq(evaluations.status, "submitted")))
      ).filter((f) => f.text)
    : [];
  const editable = OWNER_EDITABLE.includes(s.status);
  const accept = Object.entries(FILE_TYPES)
    .filter(([, t]) => category.allowedKinds.split(",").includes(t.kind))
    .map(([ext]) => `.${ext}`)
    .join(",");
  const transitionUrl = `/api/submissions/${id}/transition`;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageTitle title={s.title}><StatusBadge status={s.status} /></PageTitle>
      <p className="text-sm text-ink/60">{row.festival} — {category.title}</p>

      {editable ? (
        <section className="card">
          <ApiForm
            key={s.version}
            endpoint={`/api/submissions/${id}`}
            method="PATCH"
            submitLabel="ذخیره تغییرات"
            row={s}
            extra={{ version: s.version }}
            fields={[
              { name: "title", label: "عنوان" },
              { name: "description", label: "توضیحات", type: "textarea" },
            ]}
          />
        </section>
      ) : (
        <section className="card"><Paragraphs text={s.description || "بدون توضیح"} /></section>
      )}

      <section className="card space-y-4">
        <h2 className="font-bold">فایل‌ها ({files.length.toLocaleString("fa-IR")} از {category.maxFiles.toLocaleString("fa-IR")})</h2>
        <FileList
          files={files.map((f) => ({ id: f.id, kind: f.kind, size: f.sizeBytes, name: f.originalName }))}
          actions={editable ? (fileId) => <ActionButton endpoint={`/api/media/${fileId}`} method="DELETE" confirm className="cursor-pointer text-rose-700">حذف</ActionButton> : undefined}
        />
        {editable && files.length < category.maxFiles && <Uploader submissionId={id} accept={accept} />}
      </section>

      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        {editable && (
          <ActionButton endpoint={transitionUrl} body={{ to: "submitted", version: s.version }} className="btn-accent w-full sm:w-auto" confirm>
            ارسال برای بررسی
          </ActionButton>
        )}
        {["draft", "submitted", "needs_revision"].includes(s.status) && (
          <ActionButton endpoint={transitionUrl} body={{ to: "withdrawn", version: s.version }} className="btn-ghost w-full sm:w-auto" confirm>انصراف از شرکت</ActionButton>
        )}
        {s.status === "draft" && (
          <ActionButton endpoint={`/api/submissions/${id}`} method="DELETE" confirm className="btn-danger w-full sm:w-auto">حذف پیش‌نویس</ActionButton>
        )}
      </div>

      {feedback.length > 0 && (
        <section className="card">
          <h2 className="mb-2 font-bold">بازخورد داوران</h2>
          <ul className="list-inside list-disc space-y-2 text-sm">{feedback.map((f, i) => <li key={i}>{f.text}</li>)}</ul>
        </section>
      )}

      <section className="card">
        <h2 className="mb-3 font-bold">تاریخچه وضعیت</h2>
        <ol className="space-y-3 text-sm">
          {history.map((h) => (
            <li key={h.id} className="flex flex-wrap items-center gap-2">
              <StatusBadge status={h.toStatus} />
              <span className="text-xs text-ink/50">{formatDate(h.createdAt, true)}</span>
              {h.note && <span>— {h.note}</span>}
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
