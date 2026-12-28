import { count, desc, eq, ilike, inArray, or } from "drizzle-orm";
import { db } from "@/db";
import { roles, userRoles, users } from "@/db/schema";
import { toAsciiDigits } from "./normalize";

/** Never selects password hashes. */
export async function listUsers(q: string, page: number) {
  const term = `%${toAsciiDigits(q).replace(/[%_\\]/g, "\\$&")}%`;
  const where = q ? or(ilike(users.fullName, term), ilike(users.mobile, term)) : undefined;
  const items = await db
    .select({ id: users.id, fullName: users.fullName, mobile: users.mobile, isActive: users.isActive })
    .from(users)
    .where(where)
    .orderBy(desc(users.id))
    .limit(25)
    .offset((page - 1) * 25);
  const links = items.length
    ? await db
        .select({ userId: userRoles.userId, key: roles.key })
        .from(userRoles)
        .innerJoin(roles, eq(roles.id, userRoles.roleId))
        .where(inArray(userRoles.userId, items.map((u) => u.id)))
    : [];
  const [{ n }] = await db.select({ n: count() }).from(users).where(where);
  return { items: items.map((u) => ({ ...u, roles: links.filter((l) => l.userId === u.id).map((l) => l.key) })), total: n };
}
