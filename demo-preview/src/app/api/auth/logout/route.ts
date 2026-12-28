import { NextResponse } from "next/server";
import { logoutUser } from "@/lib/fake-data";

export async function POST() {
  await logoutUser();
  return NextResponse.json({ ok: true, redirect: "/" });
}
