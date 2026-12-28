import { PageTitle } from "@/components/ui";
import { requirePage } from "@/lib/auth";
import { formatDateTime } from "@/lib/normalize";

const LOGS = [
  { id: 1, at: "2026-12-20T09:00:00+03:30", actor: "مدیر ارشد (نمایشی)", action: "DEMO_LOGIN", entity: "session", ip: "127.0.0.1" },
  { id: 2, at: "2026-12-21T10:30:00+03:30", actor: "دبیرخانه (نمایشی)", action: "DEMO_REVIEW", entity: "submission 101", ip: "127.0.0.1" },
  { id: 3, at: "2026-12-22T12:00:00+03:30", actor: "داور (نمایشی)", action: "DEMO_EVALUATION_SAVE", entity: "assignment 1", ip: "127.0.0.1" },
];

export default async function Audit() {
  await requirePage("audit.view");
  return (
    <div>
      <PageTitle title="گزارش رخدادها (نمایشی)" />
      <p className="mb-4 text-sm text-ink/60">این رکوردها ثابت و ساختگی‌اند؛ رویدادهای واقعی ثبت نمی‌شوند.</p>
      <div className="table-wrap"><table className="table"><thead><tr><th>زمان</th><th>کاربر</th><th>رخداد</th><th>مورد</th><th>نشانی IP</th></tr></thead><tbody>
        {LOGS.map((log) => <tr key={log.id}><td>{formatDateTime(log.at)}</td><td>{log.actor}</td><td dir="ltr">{log.action}</td><td dir="ltr">{log.entity}</td><td dir="ltr">{log.ip}</td></tr>)}
      </tbody></table></div>
    </div>
  );
}
