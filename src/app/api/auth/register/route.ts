import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { roles, userRoles, users } from "@/db/schema";
import { publicRoute, readJson } from "@/lib/api";
import { audit } from "@/lib/audit";
import { createSession } from "@/lib/auth";
import { HttpError } from "@/lib/errors";
import { consumeOtp } from "@/lib/otp";
import { hashPassword } from "@/lib/password";
import { rateLimit } from "@/lib/rate-limit";
import { smsConfig } from "@/lib/sms";
import { mobile, otpCode, password, shortText } from "@/lib/validators";

export const POST = publicRoute(async ({ req, ip }) => {
  await rateLimit(`register:${ip}`, 10, 3600);
  const body = await readJson(
    req,
    z.object({ mobile, password, fullName: shortText(100).min(3), code: otpCode.optional() }),
  );
  // Phone ownership is enforced whenever an SMS provider is configured.
  const verify = !!smsConfig();
  if (verify) {
    if (!body.code) throw new HttpError(400, "کد تأیید پیامکی الزامی است");
    await consumeOtp(body.mobile, "register", body.code);
  }
  const passwordHash = await hashPassword(body.password);
  const userId = await db.transaction(async (tx) => {
    const [u] = await tx
      .insert(users)
      .values({ mobile: body.mobile, fullName: body.fullName, passwordHash, phoneVerified: verify })
      .onConflictDoNothing()
      .returning({ id: users.id });
    if (!u) throw new HttpError(409, "امکان ثبت‌نام با این شماره وجود ندارد؛ وارد شوید");
    const [role] = await tx.select().from(roles).where(eq(roles.key, "participant"));
    await tx.insert(userRoles).values({ userId: u.id, roleId: role.id });
    await audit({ actorId: u.id, action: "auth.register", entityType: "user", entityId: u.id, ip }, tx);
    return u.id;
  });
  await createSession(userId, ip, req.headers.get("user-agent") ?? "");
  return { ok: true, redirect: "/dashboard" };
});
