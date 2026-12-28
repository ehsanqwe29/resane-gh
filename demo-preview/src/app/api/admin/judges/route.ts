import { NextResponse } from "next/server";
import { getCurrentUser, hasPermission, store } from "@/lib/fake-data";
import { normalizeMobile } from "@/lib/normalize";

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user || !hasPermission(user, "judge.manage")) return NextResponse.json({ error: "دسترسی ندارید." }, { status: 403 });
  const body = await req.json().catch(() => ({}));
  const mobile = normalizeMobile(String(body.mobile ?? ""));
  const target = store().users.find((u) => u.mobile === mobile);
  if (!target) return NextResponse.json({ error: "کاربری با این موبایل پیدا نشد." }, { status: 404 });
  if (!target.roles.includes("judge")) target.roles.push("judge");
  target.expertise = String(body.expertise ?? target.expertise ?? "داوری رسانه‌ای (ساختگی)");
  return NextResponse.json({ ok: true, message: "داور نمایشی و تخصص ساختگی به کاربر اضافه شد." });
}
