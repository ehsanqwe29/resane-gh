import { NextResponse } from "next/server";
import { getCurrentUser, hasPermission } from "@/lib/fake-data";
import { updateSettings } from "@/lib/settings";

export async function PUT(req: Request) {
  const user = await getCurrentUser();
  if (!user || !hasPermission(user, "settings.manage")) {
    return NextResponse.json({ error: "دسترسی ندارید." }, { status: 403 });
  }
  const body = await req.json().catch(() => ({}));
  const allowed = ["siteName", "tagline", "heroTitle", "heroText", "tickerEnabled", "tickerSeconds", "sliderSeconds", "contactPhone", "contactEmail", "address", "footerText"] as const;
  const patch: Record<string, unknown> = {};
  for (const key of allowed) if (key in body) patch[key] = body[key];
  const settings = updateSettings(patch);
  return NextResponse.json({ ok: true, message: "تنظیمات نمایشی در حافظه ذخیره شد.", settings });
}
