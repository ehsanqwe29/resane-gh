import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { evaluations, festivals, judgeAssignments, submissions } from "@/db/schema";
import { activeJudge } from "./submissions";

export async function listAssignments(userId: number) {
  const judge = await activeJudge(userId);
  if (!judge) return [];
  return db
    .select({
      id: judgeAssignments.id,
      status: judgeAssignments.status,
      dueAt: judgeAssignments.dueAt,
      title: submissions.title,
      festival: festivals.title,
      score: evaluations.totalScore,
    })
    .from(judgeAssignments)
    .innerJoin(submissions, eq(submissions.id, judgeAssignments.submissionId))
    .innerJoin(festivals, eq(festivals.id, submissions.festivalId))
    .leftJoin(evaluations, eq(evaluations.assignmentId, judgeAssignments.id))
    .where(eq(judgeAssignments.judgeId, judge.id))
    .orderBy(desc(judgeAssignments.id));
}
