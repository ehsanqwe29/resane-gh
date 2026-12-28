import type { Metadata } from "next";
import { AuthPage } from "@/components/auth-page";

export const metadata: Metadata = { title: "ثبت‌نام" };

export default function Page() {
  return <AuthPage mode="register" title="ثبت‌نام" />;
}
