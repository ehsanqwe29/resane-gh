import Link from "next/link";
import { Empty, PageTitle } from "@/components/ui";
import { requirePage } from "@/lib/auth";
import { listAssignments } from "@/lib/jury-list";
import { formatDate } from "@/lib/normalize";

const LABEL: Record<string, string> = { assigned: "در انتظار داوری", completed: "ثبت‌شده", recused: "انصراف (تعارض منافع)" };

export default async function Jury() {
  const user = await requirePage("evaluation.submit");
  const items = await listAssignments(user.id);
  return (
    <div className="mx-auto max-w-3xl">
      <PageTitle title="کارتابل داوری" />
      {items.length ? (
        <ul className="space-y-3">
          {items.map((a) => (
            <li key={a.id} className="card flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
              <div className="min-w-0">
                {a.status === "recused" ? (
                  <span className="font-bold text-ink/50">{a.title}</span>
                ) : (
                  <Link href={`/jury/${a.id}`} className="font-bold hover:text-teal">{a.title}</Link>
                )}
                <p className="text-xs text-ink/60">{a.festival}{a.dueAt && ` · مهلت: ${formatDate(a.dueAt)}`}</p>
              </div>
              <span className="badge">{LABEL[a.status]}{a.score && ` · ${a.score}`}</span>
            </li>
          ))}
        </ul>
      ) : (
        <Empty>اثری برای داوری به شما ارجاع نشده است.</Empty>
      )}
    </div>
  );
}
