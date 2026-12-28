import { db } from "@/db";
import { getResource, listResource } from "@/lib/admin-resources";
import { readJson, route } from "@/lib/api";
import { audit } from "@/lib/audit";
import { forbidden } from "@/lib/errors";

export const GET = route({ permission: "admin.access" }, async ({ req, params, user }) => {
  const resource = getResource(params.resource);
  if (!user.permissions.has(resource.permission)) throw forbidden();
  const url = new URL(req.url);
  const page = Math.max(Number(url.searchParams.get("page")) || 1, 1);
  return listResource(params.resource, url.searchParams.get("q") ?? "", page);
});

export const POST = route({ permission: "admin.access" }, async ({ req, params, user, ip }) => {
  const resource = getResource(params.resource);
  if (!user.permissions.has(resource.permission)) throw forbidden();
  const data = await readJson(req, resource.schema);
  await resource.check?.(data, null);
  const [row] = (await db.insert(resource.table).values(data as never).returning()) as { id: number }[];
  await audit({ actorId: user.id, action: `${params.resource}.create`, entityType: params.resource, entityId: row.id, ip });
  return Response.json(row, { status: 201 });
});
