import { randomUUID } from "node:crypto";
import { count, eq } from "drizzle-orm";
import { db } from "@/db";
import { festivalCategories, mediaFiles, submissions, uploadSessions } from "@/db/schema";
import { route } from "@/lib/api";
import { audit } from "@/lib/audit";
import { forbidden, HttpError, notFound } from "@/lib/errors";
import { extensionOf, sniff } from "@/lib/filetypes";
import { fileSize, finalize, readHead, removeFile, sha256File, tmpPath } from "@/lib/storage";
import { assertEditable } from "@/lib/submissions";
import { ownUpload } from "@/lib/uploads";

export const POST = route({}, async ({ user, params, ip }) => {
  const session = await ownUpload(user.id, params.id);
  if (!session.submissionId && !user.permissions.has("content.manage")) throw forbidden();
  const temp = tmpPath(session.id);
  if (session.receivedBytes !== session.sizeBytes || (await fileSize(temp)) !== session.sizeBytes) {
    throw new HttpError(409, "بارگذاری کامل نشده است", { offset: session.receivedBytes });
  }
  const type = sniff(session.originalName, await readHead(temp));
  if (!type) {
    await db.delete(uploadSessions).where(eq(uploadSessions.id, session.id));
    await removeFile(temp);
    throw new HttpError(415, "محتوای فایل با پسوند آن همخوانی ندارد");
  }
  const sha256 = await sha256File(temp);
  const storageKey = `${randomUUID()}.${extensionOf(session.originalName)}`;

  const media = await db.transaction(async (tx) => {
    // Deleting the session first makes concurrent "complete" calls mutually exclusive.
    const claimed = await tx.delete(uploadSessions).where(eq(uploadSessions.id, session.id)).returning();
    if (!claimed.length) throw notFound();
    if (session.submissionId) {
      const [s] = await tx.select().from(submissions).where(eq(submissions.id, session.submissionId)).for("update");
      if (!s || s.userId !== user.id) throw notFound();
      assertEditable(s.status);
      const [cat] = await tx.select().from(festivalCategories).where(eq(festivalCategories.id, s.categoryId));
      const [{ n }] = await tx.select({ n: count() }).from(mediaFiles).where(eq(mediaFiles.submissionId, s.id));
      if (n >= cat.maxFiles) throw new HttpError(409, `حداکثر ${cat.maxFiles} فایل مجاز است`);
    }
    const [row] = await tx
      .insert(mediaFiles)
      .values({
        ownerId: user.id,
        submissionId: session.submissionId,
        visibility: session.submissionId ? "private" : "public",
        originalName: session.originalName,
        storageKey,
        mime: type.mime,
        kind: type.kind,
        sizeBytes: session.sizeBytes,
        sha256,
      })
      .returning();
    await finalize(session.id, storageKey);
    await audit({ actorId: user.id, action: "media.upload", entityType: "media", entityId: row.id, ip }, tx);
    return row;
  });
  return { id: media.id, sha256: media.sha256, size: media.sizeBytes };
});
