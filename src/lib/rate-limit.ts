import { sql } from "drizzle-orm";
import { db } from "@/db";
import { HttpError } from "./errors";

/** Fixed-window limiter stored in PostgreSQL so it holds across restarts and replicas. */
export async function rateLimit(key: string, limit: number, windowSeconds: number) {
  const res = await db.execute<{ count: number }>(sql`
    insert into rate_limits (key, count, window_start) values (${key}, 1, now())
    on conflict (key) do update set
      count = case when rate_limits.window_start < now() - make_interval(secs => ${windowSeconds}) then 1 else rate_limits.count + 1 end,
      window_start = case when rate_limits.window_start < now() - make_interval(secs => ${windowSeconds}) then now() else rate_limits.window_start end
    returning count
  `);
  if (Number(res.rows[0].count) > limit) {
    throw new HttpError(429, "تعداد درخواست‌ها بیش از حد مجاز است؛ کمی بعد دوباره تلاش کنید");
  }
}
