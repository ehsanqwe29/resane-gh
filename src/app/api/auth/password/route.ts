import { and, eq, ne } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { sessions, users } from "@/db/schema";
import { readJson, route } from "@/lib/api";
import { audit } from "@/lib/audit";
import { currentTokenHash } from "@/lib/auth";
import { HttpError } from "@/lib/errors";
import { hashPassword, verifyPassword } from "@/lib/password";
import { rateLimit } from "@/lib/rate-limit";
import { password } from "@/lib/validators";

export const POST = route({}, async ({ req, user, ip }) => {
  await rateLimit(`password:${user.id}`, 10, 3600);
  const body = await readJson(req, z.object({ current: z.string().max(128), password }));
  const [row] = await db.select().from(users).where(eq(users.id, user.id));
  if (!(await verifyPassword(body.current, row.passwordHash))) throw new HttpError(400, "گذرواژه فعلی نادرست است");
  await db.update(users).set({ passwordHash: await hashPassword(body.password) }).where(eq(users.id, user.id));
  await db.delete(sessions).where(and(eq(sessions.userId, user.id), ne(sessions.tokenHash, (await currentTokenHash())!)));
  await audit({ actorId: user.id, action: "auth.password_change", entityType: "user", entityId: user.id, ip });
});
