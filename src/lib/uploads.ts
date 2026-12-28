import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { uploadSessions } from "@/db/schema";
import { notFound } from "./errors";

/** Upload sessions are visible only to the user who opened them. */
export async function ownUpload(userId: number, uploadId: string) {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(uploadId)) throw notFound();
  const [s] = await db
    .select()
    .from(uploadSessions)
    .where(and(eq(uploadSessions.id, uploadId), eq(uploadSessions.userId, userId)));
  if (!s || s.expiresAt < new Date()) throw notFound();
  return s;
}
