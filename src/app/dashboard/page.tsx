import { desc, eq } from "drizzle-orm";
import Link from "next/link";
import { db } from "@/db";
import { festivals, submissions } from "@/db/schema";
import { ApiForm } from "@/components/forms";
import { Empty, PageTitle, StatusBadge } from "@/components/ui";
import { requirePage } from "@/lib/auth";
import { formatDate } from "@/lib/normalize";

export default async function Dashboard() {
  const user = await requirePage();
  const items = await db
    .select({ s: submissions, festival: festivals.title })
    .from(submissions)
    .innerJoin(festivals, eq(festivals.id, submissions.festivalId))
    .where(eq(submissions.userId, user.id))
    .orderBy(desc(submissions.id));
  const canSubmit = user.permissions.has("submission.create");
  return (
    <div className="space-y-6">
      <PageTitle title={`آثار ${user.fullName}`}>
        {canSubmit && <Link href="/dashboard/submissions/new" className="btn-accent w-full sm:w-auto">+ ارسال اثر جدید</Link>}
      </PageTitle>
      {items.length ? (
        <ul className="space-y-3">
          {items.map(({ s, festival }) => (
            <li key={s.id} className="card flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
              <div className="min-w-0">
                <Link href={`/dashboard/submissions/${s.id}`} className="font-bold break-words hover:text-teal">{s.title}</Link>
                <p className="text-xs text-ink/60">{festival} · {formatDate(s.createdAt)} · کد {s.id.toLocaleString("fa-IR", { useGrouping: false })}</p>
              </div>
              <StatusBadge status={s.status} />
            </li>
          ))}
        </ul>
      ) : (
        <Empty>هنوز اثری ثبت نکرده‌اید.</Empty>
      )}
      <details className="card">
        <summary className="cursor-pointer font-semibold min-h-11 content-center">تغییر گذرواژه</summary>
        <div className="mt-4 max-w-xl">
          <ApiForm
            endpoint="/api/auth/password"
            submitLabel="تغییر گذرواژه"
            reset
            fields={[
              { name: "current", label: "گذرواژه فعلی", type: "password" },
              { name: "password", label: "گذرواژه جدید", type: "password", hint: "حداقل ۱۰ نویسه" },
            ]}
          />
        </div>
      </details>
    </div>
  );
}
