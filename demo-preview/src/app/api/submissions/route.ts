import { NextResponse } from "next/server";
import { CATEGORIES, getCurrentUser, hasPermission, store } from "@/lib/fake-data";

/** نسخه نمایشی — ساخت پیش‌نویس با metadata فایل‌های انتخابی، بدون آپلود واقعی. */
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user || !hasPermission(user, "submission.create")) {
    return NextResponse.json({ error: "برای ارسال اثر وارد شوید." }, { status: 401 });
  }
  const body = await req.json().catch(() => ({}));
  const categoryId = Number(body.categoryId);
  const category = CATEGORIES.find((c) => c.id === categoryId);
  if (!category) return NextResponse.json({ error: "جشنواره و بخش معتبر انتخاب کنید." }, { status: 400 });
  const title = String(body.title ?? "").trim();
  if (!title) return NextResponse.json({ error: "عنوان اثر الزامی است." }, { status: 400 });
  const s = store();
  const id = s.nextId++;
  const files = Array.isArray(body.files) ? body.files.slice(0, category.maxFiles).map((f: { name?: unknown; size?: unknown; kind?: unknown }, i: number) => ({
    id: id * 10 + i,
    name: String(f.name ?? `file-${i + 1}`),
    size: Math.max(1, Number(f.size) || 1),
    kind: String(f.kind ?? "document"),
  })) : [];
  s.submissions.push({
    id,
    userId: user.id,
    festivalId: category.festivalId,
    categoryId,
    province: String(body.province ?? "تهران"),
    county: String(body.county ?? "تهران"),
    title,
    description: String(body.description ?? ""),
    status: "draft",
    finalScore: null,
    submittedAt: null,
    createdAt: new Date().toISOString(),
    files,
  });
  return NextResponse.json({ ok: true, id, redirect: `/dashboard/submissions/${id}`, message: "پیش‌نویس نمایشی ذخیره شد." });
}
