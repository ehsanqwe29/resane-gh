import { count, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { auditLogs, users } from "@/db/schema";
import { DataTable } from "@/components/data-table";
import { Empty, Pager, PageTitle } from "@/components/ui";
import { requirePage } from "@/lib/auth";
import { formatDate } from "@/lib/normalize";

export default async function Audit({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  await requirePage("audit.view");
  const page = Math.max(Number((await searchParams).page) || 1, 1);
  const items = await db
    .select({ log: auditLogs, actor: users.fullName })
    .from(auditLogs)
    .leftJoin(users, eq(users.id, auditLogs.actorId))
    .orderBy(desc(auditLogs.id))
    .limit(50)
    .offset((page - 1) * 50);
  const [{ n }] = await db.select({ n: count() }).from(auditLogs);
  return (
    <div>
      <PageTitle title="گزارش رخدادها" />
      <DataTable
        columns={[
          { key: "time", label: "زمان", render: (row) => <span className="whitespace-nowrap">{row.time}</span> },
          { key: "actor", label: "کاربر" },
          { key: "action", label: "رخداد", render: (row) => <span dir="ltr" className="block text-left">{row.action}</span> },
          { key: "entity", label: "مورد", render: (row) => <span dir="ltr" className="block text-left">{row.entity}</span> },
          { key: "ip", label: "نشانی IP", render: (row) => <span dir="ltr" className="block text-left">{row.ip}</span> },
          {
            key: "details",
            label: "جزئیات",
            className: "max-w-60",
            render: (row) => <span dir="ltr" className="block truncate text-left text-xs">{row.details}</span>,
          },
        ]}
        rows={items.map(({ log, actor }) => ({
          id: log.id,
          time: formatDate(log.createdAt, true),
          actor: actor ?? "ناشناس",
          action: log.action,
          entity: `${log.entityType} ${log.entityId}`,
          ip: log.ip,
          details: log.metadata ? JSON.stringify(log.metadata) : "",
        }))}
        empty={<Empty className="py-8 text-center text-sm text-ink/50">رخدادی ثبت نشده است.</Empty>}
      />
      <Pager page={page} total={n} size={50} />
    </div>
  );
}
