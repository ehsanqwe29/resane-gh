import { count, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { auditLogs, users } from "@/db/schema";
import { Pager, PageTitle } from "@/components/ui";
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
      <div className="table-wrap">
        <table className="table">
          <thead><tr><th>زمان</th><th>کاربر</th><th>رخداد</th><th>مورد</th><th>نشانی IP</th><th>جزئیات</th></tr></thead>
          <tbody>
            {items.map(({ log, actor }) => (
              <tr key={log.id}>
                <td className="whitespace-nowrap">{formatDate(log.createdAt, true)}</td>
                <td>{actor ?? "ناشناس"}</td>
                <td dir="ltr">{log.action}</td>
                <td dir="ltr">{log.entityType} {log.entityId}</td>
                <td dir="ltr">{log.ip}</td>
                <td dir="ltr" className="max-w-60 truncate text-xs">{log.metadata ? JSON.stringify(log.metadata) : ""}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pager page={page} total={n} size={50} />
    </div>
  );
}
