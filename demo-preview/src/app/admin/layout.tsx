import type { ReactNode } from "react";
import { PanelShell } from "@/components/panel-shell";
import { requirePage } from "@/lib/auth";
import type { Permission } from "@/lib/rbac";

const NAV: [string, string, Permission][] = [
  ["/admin", "نمای کلی", "admin.access"],
  ["/admin/submissions", "آثار", "submission.review"],
  ["/admin/judges", "داوران", "judge.manage"],
  ["/admin/festivals", "جشنواره‌ها", "festival.manage"],
  ["/admin/categories", "بخش‌ها", "festival.manage"],
  ["/admin/criteria", "معیارهای داوری", "festival.manage"],
  ["/admin/news", "اخبار", "content.manage"],
  ["/admin/featured", "اسلایدر ویژه", "content.manage"],
  ["/admin/announcements", "اطلاعیه و نوار خبر", "content.manage"],
  ["/admin/pages", "صفحات سایت", "content.manage"],
  ["/admin/users", "کاربران و نقش‌ها", "user.manage"],
  ["/admin/provinces", "استان‌ها", "location.manage"],
  ["/admin/counties", "شهرستان‌ها", "location.manage"],
  ["/admin/settings", "تنظیمات", "settings.manage"],
  ["/admin/audit", "گزارش رخدادها", "audit.view"],
];

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const user = await requirePage("admin.access");
  const nav = NAV.filter(([, , p]) => user.permissions.includes(p)).map(([h, l]): [string, string] => [h, l]);
  return <PanelShell nav={nav}>{children}</PanelShell>;
}
