import { redirect } from "next/navigation";
import { getCurrentUser, type SessionUser } from "@/lib/fake-data";
import type { Permission } from "@/lib/rbac";

/** نسخه نمایشی — همان رفتار هدایت نسخه اصلی، بدون دیتابیس. */
export async function requirePage(permission?: Permission): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (permission && !user.permissions.includes(permission)) redirect("/forbidden");
  return user;
}
