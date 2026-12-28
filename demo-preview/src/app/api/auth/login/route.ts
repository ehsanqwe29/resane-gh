import { NextResponse } from "next/server";
import { loginUser } from "@/lib/fake-data";
import { normalizeMobile } from "@/lib/normalize";

/** نسخه نمایشی — احراز هویت ساختگی، بدون دیتابیس و بدون رمز واقعی. */
export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const mobile = normalizeMobile(String(body.mobile ?? ""));
  const password = String(body.password ?? "");
  const user = await loginUser(mobile, password);
  if (!user) {
    return NextResponse.json(
      { error: "شماره موبایل یا رمز عبور اشتباه است (حساب آزمایشی را در README ببینید)." },
      { status: 401 },
    );
  }
  return NextResponse.json({
    ok: true,
    redirect: "/dashboard",
    user: { fullName: user.fullName, roles: user.roles },
  });
}
