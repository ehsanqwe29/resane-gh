import { createHmac, randomInt, timingSafeEqual } from "node:crypto";
import { and, desc, eq, gt, isNull, sql } from "drizzle-orm";
import { db } from "@/db";
import { otpRequests } from "@/db/schema";
import { env } from "./env";
import { HttpError } from "./errors";
import { rateLimit } from "./rate-limit";
import { sendOtpSms, smsConfig } from "./sms";

export type OtpPurpose = "register" | "login" | "reset";
export const OTP_TTL_SECONDS = 180;
const MAX_ATTEMPTS = 5;

const hashCode = (mobile: string, purpose: string, code: string) =>
  createHmac("sha256", env.appSecret).update(`${mobile}:${purpose}:${code}`).digest("hex");

export function assertSmsConfigured() {
  if (!smsConfig()) throw new HttpError(503, "سرویس پیامک پیکربندی نشده است");
}

export async function issueOtp(mobile: string, purpose: OtpPurpose, ip: string, deliver: boolean) {
  assertSmsConfigured();
  await rateLimit(`otp:cooldown:${mobile}`, 1, 90);
  await rateLimit(`otp:mobile:${mobile}`, 5, 3600);
  await rateLimit(`otp:ip:${ip}`, 20, 3600);
  if (!deliver) return;
  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  const [row] = await db
    .insert(otpRequests)
    .values({
      mobile,
      purpose,
      ip,
      codeHash: hashCode(mobile, purpose, code),
      expiresAt: new Date(Date.now() + OTP_TTL_SECONDS * 1000),
    })
    .returning({ id: otpRequests.id });
  try {
    await sendOtpSms(mobile, code);
    await db.update(otpRequests).set({ status: "sent" }).where(eq(otpRequests.id, row.id));
  } catch (err) {
    await db.update(otpRequests).set({ status: "failed" }).where(eq(otpRequests.id, row.id));
    console.error(JSON.stringify({ level: "error", msg: "otp delivery failed", error: (err as Error).message }));
    throw new HttpError(502, "ارسال پیامک ناموفق بود");
  }
}

/** Single-use verification with an attempt limit that is safe under concurrency. */
export async function consumeOtp(mobile: string, purpose: OtpPurpose, code: string) {
  const fail = new HttpError(400, "کد تأیید نادرست یا منقضی شده است");
  const [latest] = await db
    .select()
    .from(otpRequests)
    .where(
      and(
        eq(otpRequests.mobile, mobile),
        eq(otpRequests.purpose, purpose),
        eq(otpRequests.status, "sent"),
        isNull(otpRequests.consumedAt),
        gt(otpRequests.expiresAt, new Date()),
      ),
    )
    .orderBy(desc(otpRequests.id))
    .limit(1);
  if (!latest) throw fail;
  const counted = await db
    .update(otpRequests)
    .set({ attempts: sql`${otpRequests.attempts} + 1` })
    .where(and(eq(otpRequests.id, latest.id), sql`${otpRequests.attempts} < ${MAX_ATTEMPTS}`))
    .returning({ id: otpRequests.id });
  if (!counted.length) throw fail;
  const ok = timingSafeEqual(Buffer.from(latest.codeHash), Buffer.from(hashCode(mobile, purpose, code)));
  if (!ok) throw fail;
  const used = await db
    .update(otpRequests)
    .set({ consumedAt: new Date() })
    .where(and(eq(otpRequests.id, latest.id), isNull(otpRequests.consumedAt)))
    .returning({ id: otpRequests.id });
  if (!used.length) throw fail;
}
