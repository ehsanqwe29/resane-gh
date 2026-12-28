import { count, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { judgeAssignments, judges, users } from "@/db/schema";
import { ActionButton, ApiForm } from "@/components/forms";
import { DataTable } from "@/components/data-table";
import { Empty, PageTitle } from "@/components/ui";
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
      <DataTable
        columns={[
          { key: "name", label: "نام", primary: true },
          { key: "mobile", label: "موبایل", render: (row) => <span dir="ltr" className="block text-left">{row.mobile}</span> },
          { key: "expertise", label: "تخصص" },
          { key: "count", label: "ارجاعات" },
          {
            key: "isActive",
            label: "وضعیت",
            render: (row) => (row.isActive ? "فعال" : "غیرفعال"),
          },
        ]}
        rows={items.map(({ j, name, mobile, n }) => ({
          id: j.id,
          name,
          mobile,
          expertise: j.expertise || "—",
          count: n.toLocaleString("fa-IR"),
          isActive: j.isActive,
        }))}
        empty={<Empty className="py-8 text-center text-sm text-ink/50">داوری ثبت نشده است.</Empty>}
        actions={(row) => (
          <ActionButton endpoint={`/api/admin/judges/${row.id}`} method="PATCH" body={{ isActive: !row.isActive }} confirm>
            {row.isActive ? "فعال — غیرفعال کن" : "غیرفعال — فعال کن"}
          </ActionButton>
        )}
      />
    </div>
  );
}
