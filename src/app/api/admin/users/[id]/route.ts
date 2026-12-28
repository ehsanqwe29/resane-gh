import { eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { roles, sessions, userRoles, users } from "@/db/schema";
import { intParam, readJson, route } from "@/lib/api";
import { audit } from "@/lib/audit";
import { forbidden, HttpError, notFound } from "@/lib/errors";
import { hashPassword } from "@/lib/password";
import { canModifyUser, ROLE_KEYS } from "@/lib/rbac";
import { password } from "@/lib/validators";

export const PATCH = route({ permission: "user.manage" }, async ({ req, user, params, ip }) => {
  const targetId = intParam(params.id);
  const body = await readJson(
    req,
    z.object({
      roles: z.array(z.enum(ROLE_KEYS)).optional(),
      isActive: z.boolean().optional(),
      password: password.optional(),
    }),
  );
  if (targetId === user.id) throw new HttpError(403, "تغییر نقش یا وضعیت حساب خودتان مجاز نیست");
  const [target] = await db.select().from(users).where(eq(users.id, targetId));
  if (!target) throw notFound();
  const current = (
    await db
      .select({ key: roles.key })
      .from(userRoles)
      .innerJoin(roles, eq(roles.id, userRoles.roleId))
      .where(eq(userRoles.userId, targetId))
  ).map((r) => r.key);
  if (!canModifyUser(user.roles, current, body.roles ?? current)) throw forbidden();

  const passwordHash = body.password ? await hashPassword(body.password) : undefined;
  await db.transaction(async (tx) => {
    if (body.isActive !== undefined || passwordHash) {
      await tx.update(users).set({ isActive: body.isActive, passwordHash }).where(eq(users.id, targetId));
    }
    if (body.roles) {
      await tx.delete(userRoles).where(eq(userRoles.userId, targetId));
      if (body.roles.length) {
        const rows = await tx.select().from(roles).where(inArray(roles.key, body.roles));
        await tx.insert(userRoles).values(rows.map((r) => ({ userId: targetId, roleId: r.id })));
      }
    }
    await tx.delete(sessions).where(eq(sessions.userId, targetId));
    await audit(
      {
        actorId: user.id,
        action: "user.update",
        entityType: "user",
        entityId: targetId,
        metadata: { rolesBefore: current, roles: body.roles, isActive: body.isActive, passwordReset: !!passwordHash },
        ip,
      },
      tx,
    );
  });
});
