import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { counties, permissions, provinces, rolePermissions, roles, userRoles, users } from "@/db/schema";
import locations from "@/db/data/iran-locations.json";
import { normalizeMobile } from "./normalize";
import { hashPassword } from "./password";
import { PERMISSIONS, ROLES } from "./rbac";
import { ensureStorage } from "./storage";

/** Idempotent reference-data seeding. No sample content is ever inserted. */
export async function bootstrap() {
  await ensureStorage();
  await db.transaction(async (tx) => {
    // Serialise concurrent replicas.
    await tx.execute(sql`select pg_advisory_xact_lock(727001)`);

    await tx.insert(permissions).values(Object.entries(PERMISSIONS).map(([key, name]) => ({ key, name }))).onConflictDoNothing();
    await tx.insert(roles).values(Object.entries(ROLES).map(([key, r]) => ({ key, name: r.name }))).onConflictDoNothing();
    const roleRows = await tx.select().from(roles);
    const permRows = await tx.select().from(permissions);
    const links = roleRows.flatMap((role) =>
      (ROLES[role.key as keyof typeof ROLES]?.permissions ?? []).map((p) => ({
        roleId: role.id,
        permissionId: permRows.find((x) => x.key === p)!.id,
      })),
    );
    // role_permissions mirrors src/lib/rbac.ts, the authority used at request time.
    await tx.delete(rolePermissions);
    await tx.insert(rolePermissions).values(links);

    const existing = await tx.select({ id: provinces.id }).from(provinces).limit(1);
    if (!existing.length) {
      for (const p of locations) {
        const [row] = await tx.insert(provinces).values({ name: p.name }).returning();
        await tx.insert(counties).values(p.counties.map((name) => ({ provinceId: row.id, name }))).onConflictDoNothing();
      }
    }

    // The audit trail is append-only.
    await tx.execute(sql`
      create or replace function audit_logs_immutable() returns trigger language plpgsql as
      $$ begin raise exception 'audit_logs is append-only'; end $$`);
    await tx.execute(sql`drop trigger if exists audit_logs_no_change on audit_logs`);
    await tx.execute(sql`
      create trigger audit_logs_no_change before update or delete on audit_logs
      for each row execute function audit_logs_immutable()`);

    await tx.execute(sql`delete from rate_limits where window_start < now() - interval '1 day'`);
    await tx.execute(sql`delete from otp_requests where created_at < now() - interval '7 days'`);

    // First administrator, created only from environment variables.
    const mobile = normalizeMobile(process.env.ADMIN_MOBILE ?? "");
    const password = process.env.ADMIN_PASSWORD ?? "";
    const superRole = roleRows.find((r) => r.key === "superadmin")!;
    const admins = await tx.select().from(userRoles).where(eq(userRoles.roleId, superRole.id)).limit(1);
    if (!admins.length && mobile && password.length >= 10) {
      const [u] = await tx
        .insert(users)
        .values({ mobile, fullName: "مدیر سامانه", passwordHash: await hashPassword(password), phoneVerified: true })
        .onConflictDoNothing()
        .returning();
      if (u) await tx.insert(userRoles).values({ userId: u.id, roleId: superRole.id });
      else console.warn("ADMIN_MOBILE already belongs to an account; no role was granted");
    } else if (!admins.length) {
      console.warn("No superadmin exists. Set ADMIN_MOBILE and ADMIN_PASSWORD (10+ chars) and restart.");
    }
  });
}
