import { notFound } from "next/navigation";
import { ResourceManager } from "@/components/resource-manager";
import { Pager, PageTitle } from "@/components/ui";
import { ADMIN_PAGES } from "@/lib/admin-fields";
import { listResource, PAGE_SIZE, RESOURCES } from "@/lib/admin-resources";
import { requirePage } from "@/lib/auth";

export default async function ResourcePage({
  params,
  searchParams,
}: {
  params: Promise<{ resource: string }>;
  searchParams: Promise<{ page?: string; q?: string }>;
}) {
  const { resource } = await params;
  if (!Object.prototype.hasOwnProperty.call(ADMIN_PAGES, resource)) notFound();
  await requirePage(RESOURCES[resource].permission);
  const query = await searchParams;
  const page = Math.max(Number(query.page) || 1, 1);
  const q = query.q ?? "";
  const config = ADMIN_PAGES[resource];
  const [{ items, total }, fields] = await Promise.all([listResource(resource, q, page), config.fields()]);
  return (
    <div className="space-y-4">
      <PageTitle title={config.title}>
        {resource !== "featured" && (
          <form className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row" role="search">
            <input name="q" defaultValue={q} placeholder="جستجو" aria-label="جستجو" className="input sm:max-w-44" />
            <button className="btn-ghost">بگرد</button>
          </form>
        )}
      </PageTitle>
      {config.hint && <p className="text-sm text-ink/60">{config.hint}</p>}
      <ResourceManager
        key={resource}
        resource={resource}
        fields={fields}
        columns={config.columns}
        items={JSON.parse(JSON.stringify(items))}
      />
      <Pager page={page} total={total} size={PAGE_SIZE} query={q ? { q } : undefined} />
    </div>
  );
}
