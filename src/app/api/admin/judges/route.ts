import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { judges, roles, userRoles, users } from "@/db/schema";
import { readJson, route } from "@/lib/api";
import { audit } from "@/lib/audit";
import { HttpError } from "@/lib/errors";
import { longText, mobile } from "@/lib/validators";

export const POST = route({ permission: "judge.manage" }, async ({ req, user, ip }) => {
  const body = await readJson(req, z.object({ mobile, expertise: longText(300).default("") }));
  const [target] = await db.select().from(users).where(eq(users.mobile, body.mobile));
  if (!target) throw new HttpError(404, "کاربری با این شماره ثبت‌نام نکرده است");
  const judge = await db.transaction(async (tx) => {
    const [j] = await tx.insert(judges).values({ userId: target.id, expertise: body.expertise }).returning();
    const [role] = await tx.select().from(roles).where(eq(roles.key, "judge"));
    await tx.insert(userRoles).values({ userId: target.id, roleId: role.id }).onConflictDoNothing();
    await audit({ actorId: user.id, action: "judge.create", entityType: "judge", entityId: j.id, ip }, tx);
    return j;
  });
  return Response.json(judge, { status: 201 });
});
