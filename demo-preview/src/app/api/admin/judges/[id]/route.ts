import { NextResponse } from "next/server";
import { getCurrentUser, hasPermission, store } from "@/lib/fake-data";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user || !hasPermission(user, "judge.manage")) return NextResponse.json({ error: "دسترسی ندارید." }, { status: 403 });
  const target = store().users.find((u) => u.id === Number(id));
  if (!target) return NextResponse.json({ error: "کاربر یافت نشد." }, { status: 404 });
  const body = await req.json().catch(() => ({}));
  if (body.isActive !== undefined) target.active = Boolean(body.isActive);
  return NextResponse.json({ ok: true, message: "وضعیت داور نمایشی تغییر کرد." });
}
