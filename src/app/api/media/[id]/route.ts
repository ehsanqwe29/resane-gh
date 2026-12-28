import { eq } from "drizzle-orm";
import { db } from "@/db";
import { mediaFiles, submissions } from "@/db/schema";
import { route } from "@/lib/api";
import { audit } from "@/lib/audit";
import { getCurrentUser } from "@/lib/auth";
import { forbidden, HttpError, notFound } from "@/lib/errors";
import { extensionOf, parseRange } from "@/lib/filetypes";
import { fileSize, filePath, removeFile, streamFile } from "@/lib/storage";
import { assertEditable, canReadMedia } from "@/lib/submissions";

async function findMedia(mediaId: string) {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(mediaId)) throw notFound();
  const [m] = await db.select().from(mediaFiles).where(eq(mediaFiles.id, mediaId));
  if (!m) throw notFound();
  return m;
}

export const GET = route({ auth: false }, async ({ req, params }) => {
  const media = await findMedia(params.id);
  const user = media.visibility === "public" ? null : await getCurrentUser();
  // 404 (not 403) so that private ids cannot be probed.
  if (!(await canReadMedia(user, media))) throw notFound();

  const file = filePath(media.storageKey);
  const size = await fileSize(file).catch(() => {
    throw notFound();
  });
  const range = parseRange(req.headers.get("range"), size);
  if (range === "invalid") {
    return new Response(null, { status: 416, headers: { "content-range": `bytes */${size}` } });
  }
  const inline = ["image", "video", "audio"].includes(media.kind);
  // The original file name may identify the author, so only the owner and secretariat receive it.
  const showName = user && (user.id === media.ownerId || user.permissions.has("submission.review"));
  const downloadName = showName ? media.originalName : `file.${extensionOf(media.storageKey)}`;
  const headers = new Headers({
    "content-type": media.mime,
    "content-disposition": `${inline ? "inline" : "attachment"}; filename*=UTF-8''${encodeURIComponent(downloadName)}`,
    "accept-ranges": "bytes",
    "cache-control": media.visibility === "public" ? "public, max-age=3600" : "private, no-store",
    "x-content-type-options": "nosniff",
    "content-security-policy": "default-src 'none'; sandbox",
    "content-length": String(range ? range.end - range.start + 1 : size),
  });
  if (range) headers.set("content-range", `bytes ${range.start}-${range.end}/${size}`);
  return new Response(streamFile(file, range ?? undefined), { status: range ? 206 : 200, headers });
});

export const DELETE = route({}, async ({ user, params, ip }) => {
  const media = await findMedia(params.id);
  if (media.submissionId) {
    if (media.ownerId !== user.id) throw notFound();
    const [s] = await db.select().from(submissions).where(eq(submissions.id, media.submissionId));
    assertEditable(s.status);
  } else if (!user.permissions.has("content.manage")) {
    throw forbidden();
  }
  const deleted = await db.delete(mediaFiles).where(eq(mediaFiles.id, media.id)).returning();
  if (!deleted.length) throw new HttpError(404, "فایل پیدا نشد");
  await removeFile(filePath(media.storageKey));
  await audit({ actorId: user.id, action: "media.delete", entityType: "media", entityId: media.id, ip });
});
