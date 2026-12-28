import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { judgeAssignments } from "@/db/schema";
import { intParam, readJson, route } from "@/lib/api";
import { audit } from "@/lib/audit";
import { HttpError } from "@/lib/errors";
import { assignmentFor } from "@/lib/jury";
import { refreshScore } from "@/lib/submissions";
import { shortText } from "@/lib/validators";

/** A judge declares a conflict of interest; access to the submission ends immediately. */
export const POST = route({ permission: "evaluation.submit" }, async ({ req, user, params, ip }) => {
  const { assignment } = await assignmentFor(user.id, intParam(params.id));
  const { reason } = await readJson(req, z.object({ reason: shortText(500) }));
  if (assignment.status === "completed") throw new HttpError(409, "داوری ثبت شده است");
  await db.transaction(async (tx) => {
    await tx
      .update(judgeAssignments)
      .set({ status: "recused", recuseReason: reason })
      .where(eq(judgeAssignments.id, assignment.id));
    await audit({ actorId: user.id, action: "assignment.recuse", entityType: "assignment", entityId: assignment.id, ip }, tx);
    await refreshScore(tx, assignment.submissionId, user.id);
  });
  return { ok: true, redirect: "/jury" };
});
