import { and, count, eq, lt, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { festivalCategories, mediaFiles, uploadSessions } from "@/db/schema";
import { readJson, route } from "@/lib/api";
import { CHUNK_BYTES, env } from "@/lib/env";
import { forbidden, HttpError } from "@/lib/errors";
import { sanitizeFileName, typeForName } from "@/lib/filetypes";
import { rateLimit } from "@/lib/rate-limit";
import { createTemp, removeFile, tmpPath } from "@/lib/storage";
import { assertEditable, assertFestivalOpen, ownSubmission } from "@/lib/submissions";
import { id } from "@/lib/validators";

const MAX_CONTENT_IMAGE = 10 * 1024 * 1024;

export const POST = route({}, async ({ req, user }) => {
  await rateLimit(`upload:init:${user.id}`, 100, 3600);
  const body = await readJson(
    req,
    z.object({ name: z.string().min(1).max(255), size: z.number().int().positive(), submissionId: id.optional() }),
  );
  const name = sanitizeFileName(body.name);
  const type = typeForName(name);
  if (!type) throw new HttpError(415, "این نوع فایل مجاز نیست");
  if (body.size > env.maxUploadBytes) throw new HttpError(413, "حجم فایل از حد مجاز بیشتر است");

  const stale = await db.delete(uploadSessions).where(lt(uploadSessions.expiresAt, new Date())).returning();
  await Promise.all(stale.map((s) => removeFile(tmpPath(s.id))));

  if (body.submissionId) {
    if (!user.permissions.has("submission.create")) throw forbidden();
    const s = await ownSubmission(user, body.submissionId);
    assertEditable(s.status);
    if (s.status === "draft") await assertFestivalOpen(s.festivalId);
    const [cat] = await db.select().from(festivalCategories).where(eq(festivalCategories.id, s.categoryId));
    if (!cat.allowedKinds.split(",").includes(type.kind)) throw new HttpError(415, "این نوع فایل در این بخش پذیرفته نمی‌شود");
    const [{ n }] = await db.select({ n: count() }).from(mediaFiles).where(eq(mediaFiles.submissionId, s.id));
    if (n >= cat.maxFiles) throw new HttpError(409, `حداکثر ${cat.maxFiles} فایل مجاز است`);
  } else {
    if (!user.permissions.has("content.manage")) throw forbidden();
    if (type.kind !== "image" || body.size > MAX_CONTENT_IMAGE) throw new HttpError(415, "فقط تصویر تا ۱۰ مگابایت");
  }

  const usage = await db.execute<{ used: string; pending: string; reserved: string }>(sql`
    select
      (select coalesce(sum(size_bytes),0) from media_files where owner_id = ${user.id}) as used,
      (select count(*) from upload_sessions where user_id = ${user.id}) as pending,
      (select coalesce(sum(size_bytes),0) from upload_sessions where user_id = ${user.id}) as reserved
  `);
  if (Number(usage.rows[0].used) + Number(usage.rows[0].reserved) + body.size > env.userQuotaBytes) throw new HttpError(413, "سهمیه فضای شما کافی نیست");
  if (Number(usage.rows[0].pending) >= 10) {
    // Abandoned sessions should not lock a user out for a full day.
    const old = await db
      .delete(uploadSessions)
      .where(and(eq(uploadSessions.userId, user.id), lt(uploadSessions.createdAt, new Date(Date.now() - 3600_000))))
      .returning();
    await Promise.all(old.map((s) => removeFile(tmpPath(s.id))));
    if (!old.length) throw new HttpError(429, "تعداد بارگذاری‌های ناتمام زیاد است");
  }

  const [session] = await db
    .insert(uploadSessions)
    .values({
      userId: user.id,
      submissionId: body.submissionId ?? null,
      originalName: name,
      sizeBytes: body.size,
      expiresAt: new Date(Date.now() + 24 * 3600_000),
    })
    .returning();
  await createTemp(session.id);
  return Response.json({ id: session.id, chunkSize: CHUNK_BYTES, offset: 0 }, { status: 201 });
});
