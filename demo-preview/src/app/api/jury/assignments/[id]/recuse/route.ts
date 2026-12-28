import { NextResponse } from "next/server";
import { ASSIGNMENTS, getCurrentUser, hasPermission } from "@/lib/fake-data";

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user || !hasPermission(user, "evaluation.submit")) return NextResponse.json({ error: "دسترسی ندارید." }, { status: 403 });
  const assignment = ASSIGNMENTS.find((a) => a.id === Number(id));
  if (!assignment) return NextResponse.json({ error: "ارجاع یافت نشد." }, { status: 404 });
  assignment.status = "recused";
  return NextResponse.json({ ok: true, redirect: "/jury", message: "انصراف نمایشی ثبت شد." });
}
