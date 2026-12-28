import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import {
  evaluationCriteria,
  evaluationHistory,
  evaluations,
  evaluationScores,
  judgeAssignments,
  submissions,
} from "@/db/schema";
import { intParam, readJson, route } from "@/lib/api";
import { audit } from "@/lib/audit";
import { conflict, HttpError, notFound } from "@/lib/errors";
import { assignmentFor } from "@/lib/jury";
import { weightedTotal } from "@/lib/scoring";
import { refreshScore } from "@/lib/submissions";
import { longText } from "@/lib/validators";

export const GET = route({ permission: "evaluation.submit" }, async ({ user, params }) =>
  assignmentFor(user.id, intParam(params.id)),
);

export const PUT = route({ permission: "evaluation.submit" }, async ({ req, user, params, ip }) => {
  const { assignment, submission } = await assignmentFor(user.id, intParam(params.id));
  const body = await readJson(
    req,
    z.object({
      scores: z.record(z.string(), z.number()),
      comment: longText(5000).default(""),
      feedback: longText(3000).default(""),
      submit: z.boolean(),
      version: z.number().int().min(0),
    }),
  );
  if (assignment.status === "recused") throw notFound();

  await db.transaction(async (tx) => {
    const [s] = await tx.select().from(submissions).where(eq(submissions.id, submission.id)).for("update");
    if (s.status !== "in_judging") throw new HttpError(409, "این اثر در مرحله داوری نیست");
    const [current] = await tx.select().from(evaluations).where(eq(evaluations.assignmentId, assignment.id));
    if (current?.status === "submitted") throw new HttpError(409, "داوری ثبت نهایی شده و قفل است");
    if ((current?.version ?? 0) !== body.version) throw conflict();

    const criteria = await tx.select().from(evaluationCriteria).where(eq(evaluationCriteria.festivalId, s.festivalId));
    for (const [key, value] of Object.entries(body.scores)) {
      const c = criteria.find((x) => String(x.id) === key);
      if (!c || value < 0 || value > c.maxScore) throw new HttpError(400, "امتیاز خارج از بازه مجاز است");
    }
    let total: number | null = null;
    if (body.submit) {
      try {
        total = weightedTotal(criteria, body.scores);
      } catch (err) {
        throw new HttpError(400, (err as Error).message);
      }
    }
    const values = {
      comment: body.comment,
      feedback: body.feedback,
      totalScore: total === null ? null : String(total),
      status: body.submit ? "submitted" : "draft",
      submittedAt: body.submit ? new Date() : null,
      version: body.version + 1,
    };
    const [saved] = current
      ? await tx.update(evaluations).set(values).where(eq(evaluations.id, current.id)).returning()
      : await tx.insert(evaluations).values({ ...values, assignmentId: assignment.id }).returning();
    await tx.delete(evaluationScores).where(eq(evaluationScores.evaluationId, saved.id));
    const rows = Object.entries(body.scores).map(([k, v]) => ({
      evaluationId: saved.id,
      criterionId: Number(k),
      score: String(v),
    }));
    if (rows.length) await tx.insert(evaluationScores).values(rows);
    await tx.insert(evaluationHistory).values({
      evaluationId: saved.id,
      actorId: user.id,
      action: body.submit ? "submit" : "save",
      snapshot: { scores: body.scores, comment: body.comment, feedback: body.feedback, total },
    });
    if (body.submit) {
      await tx
        .update(judgeAssignments)
        .set({ status: "completed" })
        .where(and(eq(judgeAssignments.id, assignment.id)));
      await audit({ actorId: user.id, action: "evaluation.submit", entityType: "evaluation", entityId: saved.id, ip }, tx);
      await refreshScore(tx, s.id, user.id);
    }
  });
});
