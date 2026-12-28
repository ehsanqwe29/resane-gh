import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { judges } from "@/db/schema";
import { intParam, readJson, route } from "@/lib/api";
import { audit } from "@/lib/audit";
import { notFound } from "@/lib/errors";
import { longText } from "@/lib/validators";

export const PATCH = route({ permission: "judge.manage" }, async ({ req, user, params, ip }) => {
  const judgeId = intParam(params.id);
  const body = await readJson(req, z.object({ isActive: z.boolean().optional(), expertise: longText(300).optional() }));
  const rows = await db.update(judges).set(body).where(eq(judges.id, judgeId)).returning();
  if (!rows.length) throw notFound();
  await audit({ actorId: user.id, action: "judge.update", entityType: "judge", entityId: judgeId, metadata: body, ip });
});
