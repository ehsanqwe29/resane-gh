import { NextResponse } from "next/server";
import { getCurrentUser, hasPermission, store } from "@/lib/fake-data";
import type { Permission } from "@/lib/rbac";

/**
 * نسخه نمایشی — CRUD ساختگی برای منابع مدیریتی.
 * داده‌ها فقط در حافظه سرور Demo نگه داشته می‌شوند.
 */

const PERM: Record<string, Permission> = {
  festivals: "festival.manage",
  news: "content.manage",
  announcements: "content.manage",
  pages: "content.manage",
  users: "user.manage",
  submissions: "submission.review",
};

export async function POST(req: Request, { params }: { params: Promise<{ resource: string }> }) {
  const { resource } = await params;
  const user = await getCurrentUser();
  const perm = PERM[resource];
  if (!user || !perm || !hasPermission(user, perm)) {
    return NextResponse.json({ error: "دسترسی ندارید." }, { status: 403 });
  }
  const body = await req.json().catch(() => ({}));
  const s = store();
  const id = s.nextId++;

  if (resource === "festivals") {
    s.festivals.push({
      id,
      title: String(body.title ?? "جشنواره جدید (نمایشی)"),
      slug: String(body.slug ?? `festival-${id}`),
      summary: String(body.summary ?? ""),
      description: String(body.description ?? ""),
      status: body.status ?? "draft",
      submissionStart: String(body.submissionStart ?? new Date().toISOString()),
      submissionEnd: String(body.submissionEnd ?? new Date().toISOString()),
      blindJudging: body.blindJudging !== false,
    });
  } else if (resource === "news") {
    s.news.push({
      id,
      title: String(body.title ?? "خبر جدید (نمایشی)"),
      slug: String(body.slug ?? `news-${id}`),
      summary: String(body.summary ?? ""),
      body: String(body.body ?? ""),
      status: body.status ?? "draft",
      publishedAt: new Date().toISOString(),
      featured: body.featured === true,
    });
  } else if (resource === "announcements") {
    s.announcements.push({
      id,
      title: String(body.title ?? "اطلاعیه جدید (نمایشی)"),
      body: String(body.body ?? ""),
      linkUrl: body.linkUrl ? String(body.linkUrl) : null,
      showInTicker: body.showInTicker !== false,
      isActive: body.isActive !== false,
      priority: Number(body.priority ?? 0),
      createdAt: new Date().toISOString(),
    });
  } else if (resource === "pages") {
    s.pages.push({
      id,
      slug: String(body.slug ?? `page-${id}`),
      title: String(body.title ?? "صفحه جدید (نمایشی)"),
      body: String(body.body ?? ""),
      isPublished: body.isPublished !== false,
      showInMenu: body.showInMenu !== false,
      sortOrder: Number(body.sortOrder ?? 0),
    });
  } else if (resource === "users") {
    s.users.push({
      id,
      mobile: String(body.mobile ?? `0912${String(id).padStart(7, "0")}`),
      fullName: String(body.fullName ?? "کاربر جدید (نمایشی)"),
      password: String(body.password ?? "user123"),
      roles: Array.isArray(body.roles) ? body.roles.map(String) : [String(body.roles ?? body.role ?? "participant")],
      province: String(body.province ?? "تهران"),
      county: String(body.county ?? "تهران"),
      active: body.isActive !== false && body.active !== false,
      createdAt: new Date().toISOString(),
    });
  } else if (resource === "submissions") {
    s.submissions.push({
      id,
      userId: Number(body.userId ?? user.id),
      festivalId: Number(body.festivalId ?? 1),
      categoryId: Number(body.categoryId ?? 1),
      province: String(body.province ?? "تهران"),
      county: String(body.county ?? "تهران"),
      title: String(body.title ?? "اثر جدید (نمایشی)"),
      description: String(body.description ?? ""),
      status: body.status ?? "draft",
      finalScore: null,
      submittedAt: null,
      createdAt: new Date().toISOString(),
      files: [],
    });
  } else {
    return NextResponse.json({ error: "منبع نامعتبر است." }, { status: 404 });
  }

  return NextResponse.json({ ok: true, id, message: "ذخیره نمایشی انجام شد." });
}
