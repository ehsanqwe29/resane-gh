import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { evaluations, judgeAssignments, submissions } from "@/db/schema";
import { intParam, route } from "@/lib/api";
import { audit } from "@/lib/audit";
import { HttpError, notFound } from "@/lib/errors";
import { refreshScore } from "@/lib/submissions";

export const DELETE = route({ permission: "judge.manage" }, async ({ user, params, ip }) => {
  const assignmentId = intParam(params.id);
  await db.transaction(async (tx) => {
    const [a] = await tx.select().from(judgeAssignments).where(eq(judgeAssignments.id, assignmentId)).for("update");
    if (!a) throw notFound();
    const [s] = await tx.select().from(submissions).where(eq(submissions.id, a.submissionId));
    if (s.userId === user.id) throw new HttpError(403, "تعارض منافع");
    const done = await tx
      .select()
      .from(evaluations)
      .where(and(eq(evaluations.assignmentId, a.id), eq(evaluations.status, "submitted")));
    if (done.length) throw new HttpError(409, "داوری ثبت‌شده قابل حذف نیست");
    await tx.delete(judgeAssignments).where(eq(judgeAssignments.id, a.id));
    await audit({ actorId: user.id, action: "assignment.delete", entityType: "assignment", entityId: a.id, ip }, tx);
    await refreshScore(tx, a.submissionId, user.id);
  });
});
