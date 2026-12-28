import { createHash, randomBytes } from "node:crypto";
import { and, eq, gt, lt } from "drizzle-orm";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { db } from "@/db";
import { roles, sessions, userRoles, users } from "@/db/schema";
import { env } from "./env";
import { permissionsFor, type Permission } from "./rbac";

export const SESSION_COOKIE = "sid";
const SESSION_DAYS = 7;
const sha = (t: string) => createHash("sha256").update(t).digest("hex");

export type CurrentUser = {
  id: number;
  fullName: string;
  mobile: string;
  roles: string[];
  permissions: Set<Permission>;
};

function cookieOptions(maxAge: number) {
  return {
    httpOnly: true,
    secure: env.cookieSecure,
    sameSite: env.cookieSameSite,
    path: "/",
    maxAge,
    // Partitioned lets the session work when the app is deliberately embedded cross-site.
    ...(env.cookieSameSite === "none" ? { partitioned: true } : {}),
  } as const;
}

export async function createSession(userId: number, ip: string, userAgent: string) {
  const token = randomBytes(32).toString("base64url");
  const jar = await cookies();
  const previous = jar.get(SESSION_COOKIE)?.value;
  if (previous) await db.delete(sessions).where(eq(sessions.tokenHash, sha(previous)));
  await db.delete(sessions).where(lt(sessions.expiresAt, new Date()));
  await db.insert(sessions).values({
    tokenHash: sha(token),
    userId,
    ip,
    userAgent: userAgent.slice(0, 300),
    expiresAt: new Date(Date.now() + SESSION_DAYS * 86400_000),
  });
  jar.set(SESSION_COOKIE, token, cookieOptions(SESSION_DAYS * 86400));
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await db.delete(sessions).where(eq(sessions.tokenHash, sha(token)));
  jar.set(SESSION_COOKIE, "", cookieOptions(0));
}

export async function currentTokenHash() {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  return token ? sha(token) : null;
}

/** Roles are re-read from the database on every request, so revocation is immediate. */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const hash = await currentTokenHash();
  if (!hash) return null;
  const rows = await db
    .select({ id: users.id, fullName: users.fullName, mobile: users.mobile, role: roles.key })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .leftJoin(userRoles, eq(userRoles.userId, users.id))
    .leftJoin(roles, eq(roles.id, userRoles.roleId))
    .where(and(eq(sessions.tokenHash, hash), gt(sessions.expiresAt, new Date()), eq(users.isActive, true)));
  if (!rows.length) return null;
  const roleKeys = rows.flatMap((r) => (r.role ? [r.role] : []));
  return {
    id: rows[0].id,
    fullName: rows[0].fullName,
    mobile: rows[0].mobile,
    roles: roleKeys,
    permissions: permissionsFor(roleKeys),
  };
});

/** For server components: redirects instead of rendering protected content. */
export async function requirePage(permission?: Permission): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (permission && !user.permissions.has(permission)) redirect("/forbidden");
  return user;
}
