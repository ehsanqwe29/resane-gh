import { NextResponse } from "next/server";
import { getCurrentUser, store } from "@/lib/fake-data";

/** نسخه نمایشی — تغییر رمز فقط در حافظه همین نشست انجام می‌شود. */
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "وارد نشده‌اید." }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const current = String(body.currentPassword ?? "");
  const next = String(body.newPassword ?? "");
  const record = store().users.find((u) => u.id === user.id);
  if (!record || record.password !== current) {
    return NextResponse.json({ error: "رمز فعلی اشتباه است." }, { status: 400 });
  }
  if (next.length < 6) {
    return NextResponse.json({ error: "رمز جدید باید حداقل ۶ کاراکتر باشد." }, { status: 400 });
  }
  record.password = next;
  return NextResponse.json({ ok: true, message: "رمز عبور (نمایشی) تغییر کرد." });
}
