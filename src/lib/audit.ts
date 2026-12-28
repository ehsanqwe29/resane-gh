import { db } from "@/db";
import { auditLogs } from "@/db/schema";

type Executor = Pick<typeof db, "insert">;

export async function audit(
  entry: {
    actorId: number | null;
    action: string;
    entityType: string;
    entityId?: string | number | null;
    metadata?: Record<string, unknown>;
    ip?: string;
  },
  executor: Executor = db,
) {
  await executor.insert(auditLogs).values({
    ...entry,
    entityId: entry.entityId == null ? null : String(entry.entityId),
  });
}
