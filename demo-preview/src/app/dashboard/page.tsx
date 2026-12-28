import Link from "next/link";
import { ApiForm } from "@/components/forms";
import { Empty, PageTitle, StatusBadge } from "@/components/ui";
import { requirePage } from "@/lib/auth";
import { festivalTitle, userSubmissions } from "@/lib/fake-data";
import { formatDate } from "@/lib/normalize";

export default async function Dashboard() {
  const user = await requirePage();
  const items = userSubmissions(user.id);
  const canSubmit = user.permissions.includes("submission.create");
  return (
    <div className="space-y-6">
      <PageTitle title={`آثار ${user.fullName}`}>
        {canSubmit && <Link href="/dashboard/submissions/new" className="btn-accent">+ ارسال اثر جدید</Link>}
      </PageTitle>
      <p className="rounded-lg bg-amber-50 p-3 text-xs text-amber-900">تمام آثار و فایل‌های این بخش ساختگی و فقط در حافظه Demo هستند.</p>
      {items.length ? (
        <ul className="space-y-3">
          {items.map((s) => (
            <li key={s.id} className="card flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <Link href={`/dashboard/submissions/${s.id}`} className="font-bold hover:text-teal">{s.title}</Link>
                <p className="text-xs text-ink/60">{festivalTitle(s.festivalId)} · {formatDate(s.createdAt)} · کد {s.id.toLocaleString("fa-IR", { useGrouping: false })}</p>
              </div>
              <StatusBadge status={s.status} />
            </li>
          ))}
        </ul>
      ) : <Empty>هنوز اثری ثبت نکرده‌اید.</Empty>}
      <details className="card">
        <summary className="cursor-pointer font-semibold">تغییر گذرواژه نمایشی</summary>
        <div className="mt-4 max-w-xl">
          <ApiForm
            endpoint="/api/auth/change-password"
            submitLabel="تغییر گذرواژه (نمایشی)"
            reset
            fields={[
              { name: "currentPassword", label: "گذرواژه فعلی", type: "password" },
              { name: "newPassword", label: "گذرواژه جدید", type: "password", hint: "حداقل ۶ نویسه" },
            ]}
          />
        </div>
      </details>
    </div>
  );
}
