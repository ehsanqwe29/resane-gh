import { NextResponse } from "next/server";
import { getCurrentUser, store } from "@/lib/fake-data";
import { ALLOWED_TRANSITIONS, type SubmissionStatus } from "@/lib/workflow";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "وارد نشده‌اید." }, { status: 401 });
  const sub = store().submissions.find((s) => s.id === Number(id));
  if (!sub) return NextResponse.json({ error: "اثر یافت نشد." }, { status: 404 });
  if (sub.userId !== user.id && !user.permissions.includes("submission.review")) {
    return NextResponse.json({ error: "دسترسی ندارید." }, { status: 403 });
  }
  const body = await req.json().catch(() => ({}));
  const to = String(body.to ?? "") as SubmissionStatus;
  if (!ALLOWED_TRANSITIONS[sub.status]?.includes(to)) {
    return NextResponse.json({ error: "این تغییر وضعیت مجاز نیست." }, { status: 400 });
  }
  sub.status = to;
  if (to === "submitted" && !sub.submittedAt) sub.submittedAt = new Date().toISOString();
  return NextResponse.json({ ok: true, message: "وضعیت اثر نمایشی به‌روز شد." });
}
