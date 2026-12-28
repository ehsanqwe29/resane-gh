import Link from "next/link";
import { Empty, PageTitle } from "@/components/ui";
import { requirePage } from "@/lib/auth";
import { ASSIGNMENTS } from "@/lib/fake-data";
import { formatDate } from "@/lib/normalize";

const LABEL: Record<string, string> = { assigned: "در انتظار داوری", completed: "ثبت‌شده", recused: "انصراف (تعارض منافع)" };

export default async function Jury() {
  await requirePage("evaluation.submit");
  return (
    <div className="mx-auto max-w-3xl">
      <PageTitle title="کارتابل داوری (نمایشی)" />
      <p className="mb-4 text-sm text-ink/60">ارجاع‌ها و امتیازها فقط در حافظه Demo تغییر می‌کنند.</p>
      {ASSIGNMENTS.length ? <ul className="space-y-3">{ASSIGNMENTS.map((a) => <li key={a.id} className="card flex flex-wrap items-center justify-between gap-3"><div>{a.status === "recused" ? <span className="font-bold text-ink/50">{a.submissionTitle}</span> : <Link href={`/jury/${a.id}`} className="font-bold hover:text-teal">{a.submissionTitle}</Link>}<p className="text-xs text-ink/60">{a.festival}{a.dueAt && ` · مهلت: ${formatDate(a.dueAt)}`}</p></div><span className="badge">{LABEL[a.status]}{a.score !== null && ` · ${a.score}`}</span></li>)}</ul> : <Empty>اثری برای داوری به شما ارجاع نشده است.</Empty>}
    </div>
  );
}
