import type { Metadata } from "next";
import { AuthPage } from "@/components/auth-page";

export const metadata: Metadata = { title: "ورود به حساب" };

export default function Page() {
  return <AuthPage mode="login" title="ورود به حساب" />;
}
