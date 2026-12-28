import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { mediaFiles, submissions } from "@/db/schema";
import { intParam, readJson, route } from "@/lib/api";
import { audit } from "@/lib/audit";
import { conflict, HttpError } from "@/lib/errors";
import { filePath, removeFile } from "@/lib/storage";
import { assertEditable, ownSubmission } from "@/lib/submissions";
import { longText, shortText } from "@/lib/validators";

export const GET = route({}, async ({ user, params }) => {
  const s = await ownSubmission(user, intParam(params.id));
  const files = await db
    .select({ id: mediaFiles.id, name: mediaFiles.originalName, size: mediaFiles.sizeBytes, kind: mediaFiles.kind })
    .from(mediaFiles)
    .where(eq(mediaFiles.submissionId, s.id));
  // Scores are withheld from participants; feedback is exposed on the dashboard after judging.
  const { finalScore: _hidden, ...safe } = s;
  return { ...safe, files };
});

export const PATCH = route({ permission: "submission.create" }, async ({ req, user, params }) => {
  const s = await ownSubmission(user, intParam(params.id));
  assertEditable(s.status);
  const body = await readJson(
    req,
    z.object({ title: shortText(150), description: longText(5000), version: z.number().int() }),
  );
  const updated = await db
    .update(submissions)
    .set({ title: body.title, description: body.description, version: body.version + 1 })
    .where(and(eq(submissions.id, s.id), eq(submissions.version, body.version)))
    .returning({ version: submissions.version });
  if (!updated.length) throw conflict();
  return updated[0];
});

export const DELETE = route({ permission: "submission.create" }, async ({ user, params, ip }) => {
  const s = await ownSubmission(user, intParam(params.id));
  if (s.status !== "draft") throw new HttpError(409, "فقط پیش‌نویس قابل حذف است");
  const files = await db.select().from(mediaFiles).where(eq(mediaFiles.submissionId, s.id));
  const deleted = await db
    .delete(submissions)
    .where(and(eq(submissions.id, s.id), eq(submissions.status, "draft")))
    .returning();
  if (!deleted.length) throw conflict();
  await Promise.all(files.map((f) => removeFile(filePath(f.storageKey))));
  await audit({ actorId: user.id, action: "submission.delete", entityType: "submission", entityId: s.id, ip });
  return { ok: true, redirect: "/dashboard" };
});
