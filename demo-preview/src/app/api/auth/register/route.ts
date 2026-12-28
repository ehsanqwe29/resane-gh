import { NextResponse } from "next/server";
import { store } from "@/lib/fake-data";
import { isValidMobile, normalizeMobile } from "@/lib/normalize";

/** نسخه نمایشی — ثبت‌نام ساختگی در حافظه؛ هیچ پیامک/ایمیلی ارسال نمی‌شود. */
export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const mobile = normalizeMobile(String(body.mobile ?? ""));
  const fullName = String(body.fullName ?? "").trim();
  const password = String(body.password ?? "");

  if (!isValidMobile(mobile)) {
    return NextResponse.json({ error: "شماره موبایل معتبر نیست." }, { status: 400 });
  }
  if (!fullName) {
    return NextResponse.json({ error: "نام و نام خانوادگی الزامی است." }, { status: 400 });
  }
  if (password.length < 6) {
    return NextResponse.json({ error: "رمز عبور باید حداقل ۶ کاراکتر باشد." }, { status: 400 });
  }

  const s = store();
  if (s.users.some((u) => u.mobile === mobile)) {
    return NextResponse.json({ error: "این شماره موبایل قبلاً ثبت شده است." }, { status: 409 });
  }

  const id = s.nextId++;
  s.users.push({
    id,
    mobile,
    fullName,
    password,
    roles: ["participant"],
    province: String(body.province ?? "تهران"),
    county: String(body.county ?? "تهران"),
    active: true,
    createdAt: new Date().toISOString(),
  });

  return NextResponse.json({ ok: true, message: "ثبت‌نام نمایشی انجام شد. اکنون می‌توانید وارد شوید." });
}
