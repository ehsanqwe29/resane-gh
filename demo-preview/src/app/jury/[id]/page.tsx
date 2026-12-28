import { notFound } from "next/navigation";
import { ActionButton } from "@/components/forms";
import { EvaluationForm } from "@/components/evaluation-form";
import { FileList, PageTitle, Paragraphs, StatusBadge } from "@/components/ui";
import { requirePage } from "@/lib/auth";
import { ASSIGNMENTS, categoryTitle, festivalTitle, submissionById } from "@/lib/fake-data";
import { formatDateTime } from "@/lib/normalize";

export default async function Assignment({ params }: { params: Promise<{ id: string }> }) {
  await requirePage("evaluation.submit");
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const assignment = ASSIGNMENTS.find((a) => a.id === id);
  if (!assignment || assignment.status === "recused") notFound();
  const submission = submissionById(assignment.submissionId);
  if (!submission) notFound();
  const locked = assignment.locked || submission.status !== "in_judging";
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageTitle title={submission.title}><StatusBadge status={submission.status} /></PageTitle>
      <p className="text-sm text-ink/60">{festivalTitle(submission.festivalId)} — {categoryTitle(submission.categoryId)} · داوری بی‌نام نمایشی</p>
      <section className="card"><Paragraphs text={submission.description || "بدون توضیح"} /></section>
      <section className="card"><FileList files={submission.files} /></section>
      <section className="card">
        <h2 className="mb-4 font-bold">فرم داوری {locked && <span className="badge">قفل</span>}</h2>
        <EvaluationForm assignmentId={assignment.id} criteria={assignment.criteria} scores={assignment.scores} comment={assignment.comment} feedback={assignment.feedback} locked={locked} />
        {assignment.score !== null && <p className="mt-3 font-bold">امتیاز کل نمایشی: {assignment.score} از ۱۰۰</p>}
      </section>
      {assignment.status === "assigned" && <section className="card space-y-2"><h2 className="font-bold">اعلام تعارض منافع</h2><p className="text-sm text-ink/60">در صورت آشنایی با صاحب اثر، از داوری نمایشی انصراف دهید.</p><ActionButton endpoint={`/api/jury/assignments/${assignment.id}/recuse`}>انصراف از داوری (نمایشی)</ActionButton></section>}
      <p className="text-xs text-ink/50">مهلت نمایشی: {formatDateTime(assignment.dueAt)}</p>
    </div>
  );
}
