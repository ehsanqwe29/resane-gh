import type { Metadata } from "next";
import { AuthPage } from "@/components/auth-page";

export const metadata: Metadata = { title: "بازیابی گذرواژه" };

export default function Page() {
  return <AuthPage mode="reset" title="بازیابی گذرواژه" />;
}
