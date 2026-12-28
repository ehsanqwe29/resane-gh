import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { evaluationHistory, evaluations, judgeAssignments, submissions } from "@/db/schema";
import { intParam, readJson, route } from "@/lib/api";
import { audit } from "@/lib/audit";
import { HttpError, notFound } from "@/lib/errors";
import { refreshScore } from "@/lib/submissions";
import { shortText } from "@/lib/validators";

export const POST = route({ permission: "judge.manage" }, async ({ req, user, params, ip }) => {
  const evaluationId = intParam(params.id);
  const { reason } = await readJson(req, z.object({ reason: shortText(500) }));
  await db.transaction(async (tx) => {
    const [row] = await tx
      .select({ e: evaluations, a: judgeAssignments, s: submissions })
      .from(evaluations)
      .innerJoin(judgeAssignments, eq(judgeAssignments.id, evaluations.assignmentId))
      .innerJoin(submissions, eq(submissions.id, judgeAssignments.submissionId))
      .where(eq(evaluations.id, evaluationId))
      .for("update");
    if (!row) throw notFound();
    if (row.s.userId === user.id) throw new HttpError(403, "تعارض منافع");
    if (row.e.status !== "submitted" || !["in_judging", "judged"].includes(row.s.status)) {
      throw new HttpError(409, "این داوری قابل بازگشایی نیست");
    }
    await tx
      .update(evaluations)
      .set({ status: "draft", submittedAt: null, totalScore: null, version: row.e.version + 1 })
      .where(eq(evaluations.id, evaluationId));
    await tx.update(judgeAssignments).set({ status: "assigned" }).where(eq(judgeAssignments.id, row.a.id));
    await tx.insert(evaluationHistory).values({
      evaluationId,
      actorId: user.id,
      action: "reopen",
      snapshot: { reason, previousTotal: row.e.totalScore },
    });
    await audit(
      { actorId: user.id, action: "evaluation.reopen", entityType: "evaluation", entityId: evaluationId, metadata: { reason }, ip },
      tx,
    );
    await refreshScore(tx, row.s.id, user.id);
  });
});
