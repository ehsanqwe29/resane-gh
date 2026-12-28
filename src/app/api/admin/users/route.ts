import { inArray } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { roles, userRoles, users } from "@/db/schema";
import { readJson, route } from "@/lib/api";
import { audit } from "@/lib/audit";
import { forbidden, HttpError } from "@/lib/errors";
import { hashPassword } from "@/lib/password";
import { canModifyUser, ROLE_KEYS } from "@/lib/rbac";
import { listUsers } from "@/lib/users";
import { mobile, password, shortText } from "@/lib/validators";

export const GET = route({ permission: "user.manage" }, async ({ req }) => {
  const url = new URL(req.url);
  return listUsers(url.searchParams.get("q") ?? "", Math.max(Number(url.searchParams.get("page")) || 1, 1));
});

export const POST = route({ permission: "user.manage" }, async ({ req, user, ip }) => {
  const body = await readJson(
    req,
    z.object({ mobile, fullName: shortText(100), password, roles: z.array(z.enum(ROLE_KEYS)).min(1) }),
  );
  if (!canModifyUser(user.roles, [], body.roles)) throw forbidden();
  const passwordHash = await hashPassword(body.password);
  const created = await db.transaction(async (tx) => {
    const [u] = await tx
      .insert(users)
      .values({ mobile: body.mobile, fullName: body.fullName, passwordHash })
      .onConflictDoNothing()
      .returning({ id: users.id });
    if (!u) throw new HttpError(409, "این شماره قبلاً ثبت شده است");
    const roleRows = await tx.select().from(roles).where(inArray(roles.key, body.roles));
    await tx.insert(userRoles).values(roleRows.map((r) => ({ userId: u.id, roleId: r.id })));
    await audit(
      { actorId: user.id, action: "user.create", entityType: "user", entityId: u.id, metadata: { roles: body.roles }, ip },
      tx,
    );
    return u;
  });
  return Response.json(created, { status: 201 });
});
