import { eq } from "drizzle-orm";
import type { PgTable } from "drizzle-orm/pg-core";
import { db } from "@/db";
import { getResource } from "@/lib/admin-resources";
import { intParam, readJson, route } from "@/lib/api";
import { audit } from "@/lib/audit";
import { forbidden, notFound } from "@/lib/errors";

export const PATCH = route({ permission: "admin.access" }, async ({ req, params, user, ip }) => {
  const resource = getResource(params.resource);
  if (!user.permissions.has(resource.permission)) throw forbidden();
  const rowId = intParam(params.id);
  const patch = (await readJson(req, resource.schema.partial())) as Record<string, unknown>;
  const [existing] = await db.select().from(resource.table as PgTable).where(eq(resource.table.id, rowId));
  if (!existing) throw notFound();
  await resource.check?.({ ...(existing as object), ...patch }, rowId);
  if (Object.keys(patch).length) {
    await db.update(resource.table).set(patch as never).where(eq(resource.table.id, rowId));
    await audit({
      actorId: user.id,
      action: `${params.resource}.update`,
      entityType: params.resource,
      entityId: rowId,
      metadata: { fields: Object.keys(patch) },
      ip,
    });
  }
});

export const DELETE = route({ permission: "admin.access" }, async ({ params, user, ip }) => {
  const resource = getResource(params.resource);
  if (!user.permissions.has(resource.permission)) throw forbidden();
  const rowId = intParam(params.id);
  const rows = (await db.delete(resource.table).where(eq(resource.table.id, rowId)).returning()) as unknown[];
  if (!rows.length) throw notFound();
  await audit({ actorId: user.id, action: `${params.resource}.delete`, entityType: params.resource, entityId: rowId, ip });
});
