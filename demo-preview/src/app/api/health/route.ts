import { NextResponse } from "next/server";

export function GET() {
  return NextResponse.json({ ok: true, demo: true, database: "none", storage: "in-memory" });
}
