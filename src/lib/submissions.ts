import { and, count, eq, ne } from "drizzle-orm";
import { db } from "@/db";
import {
  evaluations,
  festivals,
  judgeAssignments,
  judges,
  mediaFiles,
  submissions,
  submissionStatusHistory,
} from "@/db/schema";
import { audit } from "./audit";
import type { CurrentUser } from "./auth";
import { conflict, HttpError, notFound } from "./errors";
import { average } from "./scoring";
import { canTransition, OWNER_EDITABLE, type ActorKind, type Status } from "./workflow";

export type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

/** Returns the submission only if `user` owns it. Others get 404 so ids cannot be probed. */
export async function ownSubmission(user: CurrentUser, id: number) {
  const [row] = await db
    .select()
    .from(submissions)
    .where(and(eq(submissions.id, id), eq(submissions.userId, user.id)));
  if (!row) throw notFound();
  return row;
}

export function assertEditable(status: string) {
  if (!OWNER_EDITABLE.includes(status)) throw new HttpError(409, "اثر در این وضعیت قابل ویرایش نیست");
}

export async function assertFestivalOpen(festivalId: number) {
  const [f] = await db.select().from(festivals).where(eq(festivals.id, festivalId));
  const now = new Date();
  if (!f || f.status !== "published" || now < f.submissionStart || now > f.submissionEnd) {
    throw new HttpError(409, "مهلت ارسال اثر برای این جشنواره باز نیست");
  }
  return f;
}

/** Judge profile of the user when (and only when) it is active. */
export async function activeJudge(userId: number) {
  const [j] = await db.select().from(judges).where(and(eq(judges.userId, userId), eq(judges.isActive, true)));
  return j ?? null;
}

export async function canReadMedia(
  user: CurrentUser | null,
  media: { visibility: string; ownerId: number; submissionId: number | null },
) {
  if (media.visibility === "public") return true;
  if (!user) return false;
  if (media.ownerId === user.id) return true;
  if (user.permissions.has("submission.review")) return true;
  if (media.submissionId && user.permissions.has("evaluation.submit")) {
    const rows = await db
      .select({ id: judgeAssignments.id })
      .from(judgeAssignments)
      .innerJoin(judges, eq(judges.id, judgeAssignments.judgeId))
      .where(
        and(
          eq(judges.userId, user.id),
          eq(judges.isActive, true),
          eq(judgeAssignments.submissionId, media.submissionId),
          ne(judgeAssignments.status, "recused"),
        ),
      );
    return rows.length > 0;
  }
  return false;
}

export async function transition(opts: {
  id: number;
  to: Status;
  actor: CurrentUser;
  kind: ActorKind;
  note: string;
  version: number;
  ip: string;
}) {
  const { id, to, actor, kind, note, version, ip } = opts;
  await db.transaction(async (tx) => {
    const [s] = await tx.select().from(submissions).where(eq(submissions.id, id)).for("update");
    if (!s || (kind === "owner" && s.userId !== actor.id)) throw notFound();
    if (s.version !== version) throw conflict();
    if (!canTransition(s.status, to, kind)) throw new HttpError(409, "این تغییر وضعیت مجاز نیست");
    if (kind === "staff" && s.userId === actor.id) {
      throw new HttpError(403, "تعارض منافع: نمی‌توانید وضعیت اثر خودتان را تغییر دهید");
    }
    if (kind === "owner" && to === "submitted") {
      if (s.status === "draft") await assertFestivalOpen(s.festivalId);
      const [{ n }] = await tx.select({ n: count() }).from(mediaFiles).where(eq(mediaFiles.submissionId, id));
      if (!n) throw new HttpError(400, "پیش از ارسال، حداقل یک فایل بارگذاری کنید");
    }
    if (kind === "staff" && to === "judged") {
      const rows = await tx.select().from(judgeAssignments).where(eq(judgeAssignments.submissionId, id));
      const active = rows.filter((r) => r.status !== "recused");
      if (!active.length || active.some((r) => r.status !== "completed")) {
        throw new HttpError(409, "هنوز همه داوری‌ها ثبت نشده است");
      }
    }
    await setStatus(tx, s.id, s.status, to, actor.id, note, s.version);
    await audit(
      { actorId: actor.id, action: "submission.status", entityType: "submission", entityId: id, metadata: { from: s.status, to }, ip },
      tx,
    );
  });
}

export async function setStatus(
  tx: Tx,
  id: number,
  from: string,
  to: Status,
  actorId: number,
  note: string,
  version: number,
) {
  await tx
    .update(submissions)
    .set({ status: to, version: version + 1, ...(to === "submitted" ? { submittedAt: new Date() } : {}) })
    .where(eq(submissions.id, id));
  await tx.insert(submissionStatusHistory).values({ submissionId: id, fromStatus: from, toStatus: to, actorId, note });
}

/** Recomputes the final score and moves between in_judging/judged. Call inside a transaction. */
export async function refreshScore(tx: Tx, submissionId: number, actorId: number) {
  const [s] = await tx.select().from(submissions).where(eq(submissions.id, submissionId)).for("update");
  const rows = await tx
    .select({ status: judgeAssignments.status, total: evaluations.totalScore, evalStatus: evaluations.status })
    .from(judgeAssignments)
    .leftJoin(evaluations, eq(evaluations.assignmentId, judgeAssignments.id))
    .where(eq(judgeAssignments.submissionId, submissionId));
  const active = rows.filter((r) => r.status !== "recused");
  const scores = active.filter((r) => r.evalStatus === "submitted").map((r) => Number(r.total));
  const final = average(scores);
  await tx.update(submissions).set({ finalScore: final === null ? null : String(final) }).where(eq(submissions.id, submissionId));
  const complete = active.length > 0 && active.every((r) => r.status === "completed");
  if (complete && s.status === "in_judging") {
    await setStatus(tx, s.id, s.status, "judged", actorId, "تکمیل همه داوری‌ها", s.version);
  } else if (!complete && s.status === "judged") {
    await setStatus(tx, s.id, s.status, "in_judging", actorId, "بازگشت به داوری", s.version);
  }
}
