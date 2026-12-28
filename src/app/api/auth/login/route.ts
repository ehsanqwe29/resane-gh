import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { roles, userRoles, users } from "@/db/schema";
import { publicRoute, readJson } from "@/lib/api";
import { audit } from "@/lib/audit";
import { createSession } from "@/lib/auth";
import { HttpError } from "@/lib/errors";
import { consumeOtp } from "@/lib/otp";
import { verifyPassword } from "@/lib/password";
import { rateLimit } from "@/lib/rate-limit";
import { permissionsFor } from "@/lib/rbac";
import { mobile, otpCode } from "@/lib/validators";

export const POST = publicRoute(async ({ req, ip }) => {
  const body = await readJson(
    req,
    z.object({ mobile, password: z.string().max(128).optional(), code: otpCode.optional() }),
  );
  await rateLimit(`login:ip:${ip}`, 30, 900);
  await rateLimit(`login:mobile:${body.mobile}`, 10, 900);

  const [user] = await db.select().from(users).where(eq(users.mobile, body.mobile));
  const roleKeys = user
    ? (
        await db
          .select({ key: roles.key })
          .from(userRoles)
          .innerJoin(roles, eq(roles.id, userRoles.roleId))
          .where(eq(userRoles.userId, user.id))
      ).map((r) => r.key)
    : [];
  const perms = permissionsFor(roleKeys);
  const bad = new HttpError(401, "شماره موبایل یا رمز/کد نادرست است");

  if (body.code) {
    await consumeOtp(body.mobile, "login", body.code);
    // Staff must use a password: protects privileged accounts against SIM-swap.
    if (!user?.isActive || perms.has("admin.access")) throw bad;
  } else {
    const ok = await verifyPassword(body.password ?? "", user?.passwordHash ?? null);
    if (!ok || !user?.isActive) {
      await audit({ actorId: null, action: "auth.login_failed", entityType: "user", entityId: user?.id, ip });
      throw bad;
    }
  }
  await createSession(user.id, ip, req.headers.get("user-agent") ?? "");
  await audit({ actorId: user.id, action: "auth.login", entityType: "user", entityId: user.id, ip });
  return { ok: true, redirect: perms.has("admin.access") ? "/admin" : perms.has("evaluation.submit") ? "/jury" : "/dashboard" };
});
