import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { sessions, users } from "@/db/schema";
import { publicRoute, readJson } from "@/lib/api";
import { audit } from "@/lib/audit";
import { consumeOtp } from "@/lib/otp";
import { hashPassword } from "@/lib/password";
import { rateLimit } from "@/lib/rate-limit";
import { mobile, otpCode, password } from "@/lib/validators";

export const POST = publicRoute(async ({ req, ip }) => {
  await rateLimit(`reset:${ip}`, 10, 3600);
  const body = await readJson(req, z.object({ mobile, code: otpCode, password }));
  await consumeOtp(body.mobile, "reset", body.code);
  const [u] = await db
    .update(users)
    .set({ passwordHash: await hashPassword(body.password), phoneVerified: true })
    .where(eq(users.mobile, body.mobile))
    .returning({ id: users.id });
  if (u) {
    await db.delete(sessions).where(eq(sessions.userId, u.id));
    await audit({ actorId: u.id, action: "auth.password_reset", entityType: "user", entityId: u.id, ip });
  }
  return { ok: true, redirect: "/login" };
});
