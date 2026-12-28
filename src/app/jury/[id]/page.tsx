import { notFound } from "next/navigation";
import { EvaluationForm } from "@/components/evaluation-form";
import { ReasonAction } from "@/components/staff-actions";
import { FileList, PageTitle, Paragraphs, StatusBadge } from "@/components/ui";
import { requirePage } from "@/lib/auth";
import { assignmentFor } from "@/lib/jury";
import { formatDate } from "@/lib/normalize";

const ACTIONS: Record<string, string> = { save: "ذخیره پیش‌نویس", submit: "ثبت نهایی", reopen: "بازگشایی توسط دبیرخانه" };

export default async function Assignment({ params }: { params: Promise<{ id: string }> }) {
  const user = await requirePage("evaluation.submit");
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const data = await assignmentFor(user.id, id).catch(() => null);
  if (!data) notFound();
  const { assignment, submission, files, criteria, evaluation, scores, history } = data;
  const locked = evaluation?.status === "submitted" || submission.status !== "in_judging";

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageTitle title={submission.title}><StatusBadge status={submission.status} /></PageTitle>
      <p className="text-sm text-ink/60">
        {submission.festival} — {submission.category} · {submission.author ? `صاحب اثر: ${submission.author}` : "داوری بی‌نام"}
      </p>
      <section className="card"><Paragraphs text={submission.description || "بدون توضیح"} /></section>
      <section className="card"><FileList files={files} /></section>
      <section className="card">
        <h2 className="mb-4 font-bold">فرم داوری {locked && <span className="badge">قفل</span>}</h2>
        <EvaluationForm
          key={evaluation?.version ?? 0}
          assignmentId={assignment.id}
          criteria={criteria}
          scores={scores}
          comment={evaluation?.comment ?? ""}
          feedback={evaluation?.feedback ?? ""}
          version={evaluation?.version ?? 0}
          locked={locked}
        />
        {evaluation?.totalScore && <p className="mt-3 font-bold">امتیاز کل: {evaluation.totalScore} از ۱۰۰</p>}
      </section>
      {history.length > 0 && (
        <section className="card text-sm">
          <h2 className="mb-2 font-bold">سابقه ارزیابی</h2>
          <ul>{history.map((h) => <li key={h.id}>{ACTIONS[h.action] ?? h.action} — {formatDate(h.createdAt, true)}</li>)}</ul>
        </section>
      )}
      {assignment.status === "assigned" && (
        <section className="card space-y-2">
          <h2 className="font-bold">اعلام تعارض منافع</h2>
          <p className="text-sm text-ink/60">در صورت آشنایی با صاحب اثر، از داوری انصراف دهید. دسترسی شما به این اثر قطع می‌شود.</p>
          <ReasonAction endpoint={`/api/jury/assignments/${assignment.id}/recuse`} label="انصراف از داوری" />
        </section>
      )}
    </div>
  );
}
