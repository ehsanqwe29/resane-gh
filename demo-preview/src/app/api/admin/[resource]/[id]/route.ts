import { NextResponse } from "next/server";
import { getCurrentUser, hasPermission, store } from "@/lib/fake-data";
import type { Permission } from "@/lib/rbac";

/** نسخه نمایشی — ویرایش/حذف ساختگی در حافظه. */

const PERM: Record<string, Permission> = {
  festivals: "festival.manage",
  news: "content.manage",
  announcements: "content.manage",
  pages: "content.manage",
  users: "user.manage",
  submissions: "submission.review",
};

function listFor(resource: string) {
  const s = store();
  if (resource === "festivals") return s.festivals;
  if (resource === "news") return s.news;
  if (resource === "announcements") return s.announcements;
  if (resource === "pages") return s.pages;
  if (resource === "users") return s.users;
  if (resource === "submissions") return s.submissions;
  return null;
}

export async function PATCH(req: Request, { params }: { params: Promise<{ resource: string; id: string }> }) {
  const { resource, id } = await params;
  const user = await getCurrentUser();
  const perm = PERM[resource];
  if (!user || !perm || !hasPermission(user, perm)) {
    return NextResponse.json({ error: "دسترسی ندارید." }, { status: 403 });
  }
  const list = listFor(resource);
  if (!list) return NextResponse.json({ error: "منبع نامعتبر است." }, { status: 404 });
  const item = (list as { id: number }[]).find((x) => x.id === Number(id));
  if (!item) return NextResponse.json({ error: "مورد یافت نشد." }, { status: 404 });

  const body = await req.json().catch(() => ({}));
  for (const [k, v] of Object.entries(body)) {
    if (k === "id") continue;
    if (resource === "users" && k === "roles") {
      (item as unknown as { roles: string[] }).roles = Array.isArray(v) ? v.map(String) : [String(v)];
      continue;
    }
    if (resource === "users" && k === "active") {
      (item as unknown as { active: boolean }).active = Boolean(v);
      continue;
    }
    (item as Record<string, unknown>)[k] = v;
  }
  return NextResponse.json({ ok: true, message: "ویرایش نمایشی انجام شد." });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ resource: string; id: string }> }) {
  const { resource, id } = await params;
  const user = await getCurrentUser();
  const perm = PERM[resource];
  if (!user || !perm || !hasPermission(user, perm)) {
    return NextResponse.json({ error: "دسترسی ندارید." }, { status: 403 });
  }
  const list = listFor(resource);
  if (!list) return NextResponse.json({ error: "منبع نامعتبر است." }, { status: 404 });
  const idx = (list as { id: number }[]).findIndex((x) => x.id === Number(id));
  if (idx === -1) return NextResponse.json({ error: "مورد یافت نشد." }, { status: 404 });
  (list as unknown[]).splice(idx, 1);
  return NextResponse.json({ ok: true, message: "حذف نمایشی انجام شد." });
}
