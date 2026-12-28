import { and, asc, desc, eq, ne } from "drizzle-orm";
import { db } from "@/db";
import {
  evaluationCriteria,
  evaluationHistory,
  evaluations,
  evaluationScores,
  festivalCategories,
  festivals,
  judgeAssignments,
  judges,
  mediaFiles,
  submissions,
  users,
} from "@/db/schema";
import { notFound } from "./errors";
import { activeJudge } from "./submissions";

/**
 * Everything a judge may see about one assignment. Returns 404 for assignments of other judges.
 * Under blind judging the participant's identity is never selected into the response.
 */
export async function assignmentFor(userId: number, assignmentId: number) {
  const judge = await activeJudge(userId);
  if (!judge) throw notFound();
  const [assignment] = await db
    .select()
    .from(judgeAssignments)
    .where(
      and(
        eq(judgeAssignments.id, assignmentId),
        eq(judgeAssignments.judgeId, judge.id),
        ne(judgeAssignments.status, "recused"),
      ),
    );
  if (!assignment) throw notFound();
  const [row] = await db
    .select({ s: submissions, festival: festivals, category: festivalCategories.title, author: users.fullName })
    .from(submissions)
    .innerJoin(festivals, eq(festivals.id, submissions.festivalId))
    .innerJoin(festivalCategories, eq(festivalCategories.id, submissions.categoryId))
    .innerJoin(users, eq(users.id, submissions.userId))
    .where(eq(submissions.id, assignment.submissionId));
  const files = await db
    .select({ id: mediaFiles.id, size: mediaFiles.sizeBytes, kind: mediaFiles.kind, mime: mediaFiles.mime })
    .from(mediaFiles)
    .where(eq(mediaFiles.submissionId, row.s.id))
    .orderBy(asc(mediaFiles.createdAt));
  const criteria = await db
    .select()
    .from(evaluationCriteria)
    .where(eq(evaluationCriteria.festivalId, row.s.festivalId))
    .orderBy(asc(evaluationCriteria.sortOrder), asc(evaluationCriteria.id));
  const [evaluation] = await db.select().from(evaluations).where(eq(evaluations.assignmentId, assignment.id));
  const scores: Record<string, number> = {};
  let history: { id: number; action: string; createdAt: Date }[] = [];
  if (evaluation) {
    for (const r of await db.select().from(evaluationScores).where(eq(evaluationScores.evaluationId, evaluation.id))) {
      scores[String(r.criterionId)] = Number(r.score);
    }
    history = await db
      .select({ id: evaluationHistory.id, action: evaluationHistory.action, createdAt: evaluationHistory.createdAt })
      .from(evaluationHistory)
      .where(eq(evaluationHistory.evaluationId, evaluation.id))
      .orderBy(desc(evaluationHistory.id))
      .limit(30);
  }
  return {
    assignment,
    submission: {
      id: row.s.id,
      title: row.s.title,
      description: row.s.description,
      status: row.s.status,
      festival: row.festival.title,
      category: row.category,
      author: row.festival.blindJudging ? null : row.author,
    },
    files,
    criteria,
    evaluation: evaluation ?? null,
    scores,
    history,
  };
}
