import { NextResponse } from "next/server";
import { getCurrentUser, store } from "@/lib/fake-data";
import { ALLOWED_TRANSITIONS, OWNER_EDITABLE, type SubmissionStatus } from "@/lib/workflow";

/** نسخه نمایشی — ویرایش metadata و تغییر وضعیت در حافظه. */
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "وارد نشده‌اید." }, { status: 401 });
  const sub = store().submissions.find((s) => s.id === Number(id));
  if (!sub) return NextResponse.json({ error: "اثر یافت نشد." }, { status: 404 });
  const isOwner = sub.userId === user.id;
  const isStaff = user.permissions.includes("submission.review");
  if (!isOwner && !isStaff) return NextResponse.json({ error: "دسترسی ندارید." }, { status: 403 });
  const body = await req.json().catch(() => ({}));

  if (body.title !== undefined || body.description !== undefined) {
    if (!isOwner || !OWNER_EDITABLE.includes(sub.status)) {
      return NextResponse.json({ error: "این اثر قابل ویرایش نیست." }, { status: 400 });
    }
    if (body.title !== undefined) sub.title = String(body.title).trim() || sub.title;
    if (body.description !== undefined) sub.description = String(body.description);
  }

  if (body.status !== undefined || body.to !== undefined) {
    const to = String(body.status ?? body.to ?? "") as SubmissionStatus;
    if (!ALLOWED_TRANSITIONS[sub.status]?.includes(to)) {
      return NextResponse.json({ error: "این تغییر وضعیت مجاز نیست." }, { status: 400 });
    }
    sub.status = to;
    if (to === "submitted" && !sub.submittedAt) sub.submittedAt = new Date().toISOString();
  }
  return NextResponse.json({ ok: true, message: "تغییرات نمایشی ذخیره شد." });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "وارد نشده‌اید." }, { status: 401 });
  const list = store().submissions;
  const index = list.findIndex((s) => s.id === Number(id));
  if (index === -1) return NextResponse.json({ error: "اثر یافت نشد." }, { status: 404 });
  const sub = list[index];
  if (sub.userId !== user.id || sub.status !== "draft") {
    return NextResponse.json({ error: "فقط پیش‌نویس متعلق به خود شما قابل حذف است." }, { status: 403 });
  }
  list.splice(index, 1);
  return NextResponse.json({ ok: true, redirect: "/dashboard", message: "پیش‌نویس نمایشی حذف شد." });
}
