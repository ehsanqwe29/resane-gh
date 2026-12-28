import { count, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { judgeAssignments, judges, users } from "@/db/schema";
import { ActionButton, ApiForm } from "@/components/forms";
import { PageTitle } from "@/components/ui";
import { requirePage } from "@/lib/auth";

export default async function Judges() {
  await requirePage("judge.manage");
  const items = await db
    .select({ j: judges, name: users.fullName, mobile: users.mobile, n: count(judgeAssignments.id) })
    .from(judges)
    .innerJoin(users, eq(users.id, judges.userId))
    .leftJoin(judgeAssignments, eq(judgeAssignments.judgeId, judges.id))
    .groupBy(judges.id, users.id)
    .orderBy(desc(judges.id));
  return (
    <div className="space-y-5">
      <PageTitle title="داوران" />
      <section className="card">
        <h2 className="mb-3 font-bold">افزودن داور از کاربران ثبت‌نام‌شده</h2>
        <ApiForm endpoint="/api/admin/judges" submitLabel="افزودن" reset
          fields={[{ name: "mobile", label: "شماره موبایل کاربر", type: "tel" }, { name: "expertise", label: "تخصص", optional: true }]} />
      </section>
      <div className="table-wrap">
        <table className="table">
          <thead><tr><th>نام</th><th>موبایل</th><th>تخصص</th><th>ارجاعات</th><th>وضعیت</th></tr></thead>
          <tbody>
            {items.map(({ j, name, mobile, n }) => (
              <tr key={j.id}>
                <td>{name}</td><td dir="ltr">{mobile}</td><td>{j.expertise || "—"}</td><td>{n.toLocaleString("fa-IR")}</td>
                <td>
                  <ActionButton endpoint={`/api/admin/judges/${j.id}`} method="PATCH" body={{ isActive: !j.isActive }} confirm>
                    {j.isActive ? "فعال — غیرفعال کن" : "غیرفعال — فعال کن"}
                  </ActionButton>
                </td>
              </tr>
            ))}
            {!items.length && <tr><td colSpan={5} className="py-8 text-center text-ink/50">داوری ثبت نشده است.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
