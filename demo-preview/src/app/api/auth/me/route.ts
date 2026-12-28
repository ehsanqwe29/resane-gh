import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/fake-data";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ user: null });
  return NextResponse.json({
    user: {
      id: user.id,
      fullName: user.fullName,
      mobile: user.mobile,
      roles: user.roles,
      roleNames: user.roleNames,
      permissions: user.permissions,
    },
  });
}
