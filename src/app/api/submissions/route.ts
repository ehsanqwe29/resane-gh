import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { counties, festivalCategories, submissions, submissionStatusHistory } from "@/db/schema";
import { readJson, route } from "@/lib/api";
import { audit } from "@/lib/audit";
import { HttpError } from "@/lib/errors";
import { rateLimit } from "@/lib/rate-limit";
import { assertFestivalOpen } from "@/lib/submissions";
import { id, longText, shortText } from "@/lib/validators";

export const GET = route({ permission: "submission.create" }, async ({ user }) => ({
  items: await db.select().from(submissions).where(eq(submissions.userId, user.id)).orderBy(desc(submissions.id)),
}));

export const POST = route({ permission: "submission.create" }, async ({ req, user, ip }) => {
  await rateLimit(`submission:create:${user.id}`, 30, 3600);
  const body = await readJson(
    req,
    z.object({ categoryId: id, provinceId: id, countyId: id, title: shortText(150), description: longText(5000) }),
  );
  const [category] = await db.select().from(festivalCategories).where(eq(festivalCategories.id, body.categoryId));
  if (!category) throw new HttpError(400, "بخش انتخاب‌شده معتبر نیست");
  await assertFestivalOpen(category.festivalId);
  const [county] = await db
    .select()
    .from(counties)
    .where(and(eq(counties.id, body.countyId), eq(counties.provinceId, body.provinceId)));
  if (!county) throw new HttpError(400, "شهرستان با استان همخوانی ندارد");

  const created = await db.transaction(async (tx) => {
    const [s] = await tx
      .insert(submissions)
      .values({ ...body, festivalId: category.festivalId, userId: user.id })
      .returning();
    await tx.insert(submissionStatusHistory).values({ submissionId: s.id, toStatus: "draft", actorId: user.id });
    await audit({ actorId: user.id, action: "submission.create", entityType: "submission", entityId: s.id, ip }, tx);
    return s;
  });
  return Response.json({ id: created.id, redirect: `/dashboard/submissions/${created.id}` }, { status: 201 });
});
