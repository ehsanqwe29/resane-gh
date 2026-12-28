import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-forms";
import { getCurrentUser } from "@/lib/fake-data";

export default async function LoginPage() {
  if (await getCurrentUser()) redirect("/dashboard");
  return (
    <div className="container-x max-w-md py-12">
      <div className="card">
        <h1 className="mb-2 text-2xl font-extrabold">ورود به نسخه نمایشی</h1>
        <p className="mb-5 text-sm text-ink/60">از حساب‌های ساختگی پایین استفاده کنید.</p>
        <AuthForm mode="login" />
      </div>
    </div>
  );
}
