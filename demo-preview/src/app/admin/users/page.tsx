import { ResourceManager } from "@/components/resource-manager";
import { PageTitle } from "@/components/ui";
import { requirePage } from "@/lib/auth";
import { getResourceConfig } from "@/lib/admin-resources";

export default async function Users() {
  await requirePage("user.manage");
  const config = getResourceConfig("users")!;
  return <div className="space-y-4"><PageTitle title="کاربران و نقش‌ها (نمایشی)" /><p className="text-sm text-ink/60">نقش‌ها و وضعیت کاربران فقط در حافظه Demo تغییر می‌کنند.</p><ResourceManager resource="users" fields={config.fields} columns={config.columns} items={config.items} /></div>;
}
