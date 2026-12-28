import { and, asc, eq, ne } from "drizzle-orm";
import { notFound } from "next/navigation";
import { db } from "@/db";
import {
  counties,
  evaluations,
  festivals,
  judgeAssignments,
  judges,
  mediaFiles,
  provinces,
  submissions,
  submissionStatusHistory,
  users,
} from "@/db/schema";
import { ActionButton, ApiForm } from "@/components/forms";
import { ReasonAction, StatusActions } from "@/components/staff-actions";
import { FileList, PageTitle, Paragraphs, StatusBadge } from "@/components/ui";
import { requirePage } from "@/lib/auth";
import { formatDate } from "@/lib/normalize";
import { allowedTransitions, STATUS_LABELS } from "@/lib/workflow";

export default async function AdminSubmission({ params }: { params: Promise<{ id: string }> }) {
  const user = await requirePage("submission.review");
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const [row] = await db
    .select({ s: submissions, author: users.fullName, mobile: users.mobile, province: provinces.name, county: counties.name, festival: festivals.title })
    .from(submissions)
    .innerJoin(users, eq(users.id, submissions.userId))
    .innerJoin(provinces, eq(provinces.id, submissions.provinceId))
    .innerJoin(counties, eq(counties.id, submissions.countyId))
    .innerJoin(festivals, eq(festivals.id, submissions.festivalId))
    .where(and(eq(submissions.id, id), ne(submissions.status, "draft")));
  if (!row) notFound();
  const { s } = row;
  const [files, history, assignments, judgeRows] = await Promise.all([
    db.select().from(mediaFiles).where(eq(mediaFiles.submissionId, id)),
    db
      .select({ h: submissionStatusHistory, actor: users.fullName })
      .from(submissionStatusHistory)
      .innerJoin(users, eq(users.id, submissionStatusHistory.actorId))
      .where(eq(submissionStatusHistory.submissionId, id))
      .orderBy(asc(submissionStatusHistory.id)),
    db
      .select({ a: judgeAssignments, judge: users.fullName, e: evaluations })
      .from(judgeAssignments)
      .innerJoin(judges, eq(judges.id, judgeAssignments.judgeId))
      .innerJoin(users, eq(users.id, judges.userId))
      .leftJoin(evaluations, eq(evaluations.assignmentId, judgeAssignments.id))
      .where(eq(judgeAssignments.submissionId, id)),
    db
      .select({ id: judges.id, name: users.fullName, userId: users.id })
      .from(judges)
      .innerJoin(users, eq(users.id, judges.userId))
      .where(eq(judges.isActive, true)),
  ]);
  const canJudge = user.permissions.has("judge.manage");
  const own = s.userId === user.id;
  const available = judgeRows.filter((j) => j.userId !== s.userId && !assignments.some((a) => a.a.judgeId === j.id));

  return (
    <div className="space-y-5">
      <PageTitle title={s.title}><StatusBadge status={s.status} /></PageTitle>
      <section className="card space-y-2 text-sm">
        <p>صاحب اثر: {row.author} <span dir="ltr">({row.mobile})</span></p>
        <p>{row.festival} · {row.province} / {row.county} · ارسال: {formatDate(s.submittedAt, true)}</p>
        <p>امتیاز نهایی: <b>{s.finalScore ?? "—"}</b></p>
        <Paragraphs text={s.description} />
      </section>
      <section className="card"><FileList files={files.map((f) => ({ id: f.id, kind: f.kind, size: f.sizeBytes, name: f.originalName }))} /></section>
      <section className="card">
        <h2 className="mb-3 font-bold">تغییر وضعیت</h2>
        {own ? (
          <p className="text-sm text-rose-700">تعارض منافع: این اثر متعلق به شماست.</p>
        ) : (
          <StatusActions key={s.version} submissionId={s.id} version={s.version}
            options={allowedTransitions(s.status, "staff").map((v) => ({ value: v, label: STATUS_LABELS[v] }))} />
        )}
      </section>
      {canJudge && (
        <section className="card space-y-4">
          <h2 className="font-bold">داوران و ارزیابی‌ها</h2>
          {assignments.map(({ a, judge, e }) => (
            <div key={a.id} className="space-y-2 rounded-xl border border-ink/10 p-3 text-sm">
              <p className="font-semibold">
                {judge} <span className="badge">{a.status === "completed" ? "ثبت‌شده" : a.status === "recused" ? "انصراف" : "در انتظار"}</span>
              </p>
              {a.recuseReason && <p>دلیل انصراف: {a.recuseReason}</p>}
              {e?.status === "submitted" ? (
                <>
                  <p>امتیاز: <b>{e.totalScore}</b></p>
                  {e.comment && <p>یادداشت: {e.comment}</p>}
                  {e.feedback && <p>بازخورد: {e.feedback}</p>}
                  <ReasonAction endpoint={`/api/admin/evaluations/${e.id}/reopen`} label="بازگشایی داوری" />
                </>
              ) : (
                <ActionButton endpoint={`/api/admin/assignments/${a.id}`} method="DELETE" confirm>حذف ارجاع</ActionButton>
              )}
            </div>
          ))}
          {!assignments.length && <p className="text-sm text-ink/50">داوری تعیین نشده است.</p>}
          {["approved", "in_judging"].includes(s.status) && (
            <ApiForm
              key={assignments.length}
              endpoint="/api/admin/assignments"
              submitLabel="ارجاع به داور"
              extra={{ submissionId: s.id }}
              fields={[
                { name: "judgeId", label: "داور", type: "select", numeric: true, options: available.map((j) => ({ value: j.id, label: j.name })) },
                { name: "dueAt", label: "مهلت داوری", type: "datetime", nullable: true },
              ]}
            />
          )}
        </section>
      )}
      <section className="card">
        <h2 className="mb-3 font-bold">تاریخچه</h2>
        <ol className="space-y-2 text-sm">
          {history.map(({ h, actor }) => (
            <li key={h.id} className="flex flex-wrap items-center gap-2">
              <StatusBadge status={h.toStatus} /> {actor} · {formatDate(h.createdAt, true)} {h.note && `— ${h.note}`}
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
