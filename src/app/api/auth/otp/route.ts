import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { users } from "@/db/schema";
import { publicRoute, readJson } from "@/lib/api";
import { issueOtp } from "@/lib/otp";
import { mobile } from "@/lib/validators";

export const POST = publicRoute(async ({ req, ip }) => {
  const body = await readJson(req, z.object({ mobile, purpose: z.enum(["register", "login", "reset"]) }));
  const [user] = await db.select({ active: users.isActive }).from(users).where(eq(users.mobile, body.mobile));
  // Same response either way, so this endpoint does not reveal which numbers have accounts.
  const deliver = body.purpose === "register" ? !user : !!user?.active;
  await issueOtp(body.mobile, body.purpose, ip, deliver);
  return { ok: true, message: "در صورت مجاز بودن شماره، کد تأیید ارسال شد" };
});
