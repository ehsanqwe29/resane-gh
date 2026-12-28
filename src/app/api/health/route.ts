import { constants } from "node:fs";
import { access } from "node:fs/promises";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { env } from "@/lib/env";
import { ensureStorage } from "@/lib/storage";

export const dynamic = "force-dynamic";

/** Readiness: database reachable, schema present and storage writable. */
export async function GET() {
  const checks = { database: false, schema: false, storage: false };
  try {
    await db.execute(sql`select 1`);
    checks.database = true;
    await db.execute(sql`select 1 from users limit 1`);
    checks.schema = true;
  } catch {
    /* reported below */
  }
  try {
    await ensureStorage();
    await access(env.storageDir, constants.W_OK);
    checks.storage = true;
  } catch {
    /* reported below */
  }
  const ok = Object.values(checks).every(Boolean);
  return Response.json({ ok, checks }, { status: ok ? 200 : 503 });
}
