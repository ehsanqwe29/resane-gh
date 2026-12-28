import { NextResponse } from "next/server";
import { ASSIGNMENTS, getCurrentUser, hasPermission } from "@/lib/fake-data";

/** نسخه نمایشی — ثبت داوری در حافظه (بدون دیتابیس). */
export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user || !hasPermission(user, "evaluation.submit")) {
    return NextResponse.json({ error: "دسترسی ندارید." }, { status: 403 });
  }
  const a = ASSIGNMENTS.find((x) => x.id === Number(id));
  if (!a) return NextResponse.json({ error: "ارجاع یافت نشد." }, { status: 404 });
  if (a.locked) return NextResponse.json({ error: "این داوری ثبت نهایی شده است." }, { status: 409 });

  const body = await req.json().catch(() => ({}));
  const scores: Record<number, number> = {};
  for (const [k, v] of Object.entries(body.scores ?? {})) {
    const n = Number(v);
    if (!Number.isNaN(n)) scores[Number(k)] = n;
  }
  a.scores = scores;
  a.comment = String(body.comment ?? "");
  a.feedback = String(body.feedback ?? "");

  if (body.submit === true) {
    const total = a.criteria.reduce((sum, c) => sum + (scores[c.id] ?? 0) * c.weight, 0);
    const max = a.criteria.reduce((sum, c) => sum + c.maxScore * c.weight, 0) || 1;
    a.score = Math.round((total / max) * 100 * 100) / 100;
    a.status = "completed";
    a.locked = true;
    return NextResponse.json({ ok: true, message: "داوری ثبت نهایی شد (نمایشی)." });
  }
  return NextResponse.json({ ok: true, message: "پیش‌نویس ذخیره شد (نمایشی)." });
}
