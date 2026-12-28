import { NextResponse } from "next/server";
import { store } from "@/lib/fake-data";
import { normalizeMobile } from "@/lib/normalize";

/** نسخه نمایشی — هیچ پیامک/ایمیلی ارسال نمی‌شود؛ فقط پیام نمایشی برمی‌گرداند. */
export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const mobile = normalizeMobile(String(body.mobile ?? ""));
  const exists = store().users.some((u) => u.mobile === mobile);
  return NextResponse.json({
    ok: true,
    message: exists
      ? "در نسخه نمایشی، کد بازیابی ارسال نمی‌شود. از حساب‌های آزمایشی README استفاده کنید."
      : "اگر این شماره ثبت شده باشد، کد بازیابی ارسال می‌شود (در نسخه نمایشی ارسال نمی‌شود).",
  });
}
