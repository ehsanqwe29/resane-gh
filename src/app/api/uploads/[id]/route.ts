import { eq } from "drizzle-orm";
import { db } from "@/db";
import { uploadSessions } from "@/db/schema";
import { route } from "@/lib/api";
import { CHUNK_BYTES } from "@/lib/env";
import { HttpError, notFound } from "@/lib/errors";
import { appendChunk, receiveChunk, removeFile, tmpPath } from "@/lib/storage";
import { ownUpload } from "@/lib/uploads";

/** Resume support: the client asks how many bytes the server already holds. */
export const GET = route({}, async ({ user, params }) => {
  const s = await ownUpload(user.id, params.id);
  return { offset: s.receivedBytes, size: s.sizeBytes, chunkSize: CHUNK_BYTES };
});

export const PUT = route({}, async ({ req, user, params }) => {
  const session = await ownUpload(user.id, params.id);
  const offset = Number(new URL(req.url).searchParams.get("offset"));
  if (offset !== session.receivedBytes) {
    throw new HttpError(409, "موقعیت قطعه نادرست است", { offset: session.receivedBytes });
  }
  if (!req.body) throw new HttpError(400, "بدنه درخواست خالی است");
  const { part, size } = await receiveChunk(req.body, Math.min(CHUNK_BYTES, session.sizeBytes - offset));
  try {
    if (!size) throw new HttpError(400, "بدنه درخواست خالی است");
    await db.transaction(async (tx) => {
      const [locked] = await tx.select().from(uploadSessions).where(eq(uploadSessions.id, session.id)).for("update");
      if (!locked) throw notFound();
      if (locked.receivedBytes !== offset) {
        throw new HttpError(409, "موقعیت قطعه نادرست است", { offset: locked.receivedBytes });
      }
      await appendChunk(session.id, part, offset);
      await tx.update(uploadSessions).set({ receivedBytes: offset + size }).where(eq(uploadSessions.id, session.id));
    });
  } finally {
    await removeFile(part);
  }
  return { offset: offset + size };
});

export const DELETE = route({}, async ({ user, params }) => {
  const s = await ownUpload(user.id, params.id);
  await db.delete(uploadSessions).where(eq(uploadSessions.id, s.id));
  await removeFile(tmpPath(s.id));
});
