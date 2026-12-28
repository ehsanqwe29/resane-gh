import { notFound } from "next/navigation";
import { ResourceManager } from "@/components/resource-manager";
import { PageTitle } from "@/components/ui";
import { requirePage } from "@/lib/auth";
import { getResourceConfig } from "@/lib/admin-resources";
import type { Permission } from "@/lib/rbac";

const PERMISSION: Record<string, Permission> = {
  festivals: "festival.manage",
  categories: "festival.manage",
  criteria: "festival.manage",
  news: "content.manage",
  featured: "content.manage",
  announcements: "content.manage",
  pages: "content.manage",
  users: "user.manage",
  provinces: "location.manage",
  counties: "location.manage",
};

export default async function ResourcePage({ params, searchParams }: { params: Promise<{ resource: string }>; searchParams: Promise<{ q?: string }> }) {
  const { resource } = await params;
  const permission = PERMISSION[resource];
  if (!permission) notFound();
  await requirePage(permission);
  const config = getResourceConfig(resource);
  if (!config) notFound();
  const q = (await searchParams).q ?? "";
  const items = q ? config.items.filter((item) => JSON.stringify(item).includes(q)) : config.items;
  return (
    <div className="space-y-4">
      <PageTitle title={config.title}>
        <form className="flex gap-2" role="search"><input name="q" defaultValue={q} placeholder="جستجو" aria-label="جستجو" className="input w-44" /><button className="btn-ghost">بگرد</button></form>
      </PageTitle>
      {config.hint && <p className="text-sm text-ink/60">{config.hint}</p>}
      <ResourceManager key={resource} resource={resource} fields={config.fields} columns={config.columns} items={items} readOnly={config.readOnly} />
    </div>
  );
}
