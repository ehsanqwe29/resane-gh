import { and, count, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { evaluationCriteria, judgeAssignments, judges, submissions } from "@/db/schema";
import { readJson, route } from "@/lib/api";
import { audit } from "@/lib/audit";
import { HttpError, notFound } from "@/lib/errors";
import { setStatus } from "@/lib/submissions";
import { id, optionalDate } from "@/lib/validators";

export const POST = route({ permission: "judge.manage" }, async ({ req, user, ip }) => {
  const body = await readJson(req, z.object({ submissionId: id, judgeId: id, dueAt: optionalDate }));
  const created = await db.transaction(async (tx) => {
    const [s] = await tx.select().from(submissions).where(eq(submissions.id, body.submissionId)).for("update");
    if (!s) throw notFound();
    if (s.userId === user.id) throw new HttpError(403, "تعارض منافع: نمی‌توانید برای اثر خودتان داور تعیین کنید");
    if (s.status !== "approved" && s.status !== "in_judging") {
      throw new HttpError(409, "فقط آثار تأیید‌شده قابل ارجاع به داوری هستند");
    }
    const [judge] = await tx.select().from(judges).where(and(eq(judges.id, body.judgeId), eq(judges.isActive, true)));
    if (!judge) throw new HttpError(400, "داور فعال پیدا نشد");
    if (judge.userId === s.userId) throw new HttpError(409, "تعارض منافع: داور صاحب این اثر است");
    const [{ n }] = await tx
      .select({ n: count() })
      .from(evaluationCriteria)
      .where(eq(evaluationCriteria.festivalId, s.festivalId));
    if (!n) throw new HttpError(409, "ابتدا معیارهای داوری جشنواره را تعریف کنید");
    const [a] = await tx.insert(judgeAssignments).values({ ...body, assignedBy: user.id }).returning();
    if (s.status === "approved") await setStatus(tx, s.id, s.status, "in_judging", user.id, "ارجاع به داوری", s.version);
    await audit(
      {
        actorId: user.id,
        action: "assignment.create",
        entityType: "assignment",
        entityId: a.id,
        metadata: { submissionId: s.id, judgeId: judge.id },
        ip,
      },
      tx,
    );
    return a;
  });
  return Response.json(created, { status: 201 });
});
