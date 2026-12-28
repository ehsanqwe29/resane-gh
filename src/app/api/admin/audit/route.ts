import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { auditLogs, users } from "@/db/schema";
import { route } from "@/lib/api";

export const GET = route({ permission: "audit.view" }, async ({ req }) => {
  const page = Math.max(Number(new URL(req.url).searchParams.get("page")) || 1, 1);
  return {
    items: await db
      .select({ log: auditLogs, actor: users.fullName })
      .from(auditLogs)
      .leftJoin(users, eq(users.id, auditLogs.actorId))
      .orderBy(desc(auditLogs.id))
      .limit(50)
      .offset((page - 1) * 50),
  };
});
