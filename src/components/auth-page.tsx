import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { smsConfig } from "@/lib/sms";
import { AuthForm } from "./auth-forms";

export async function AuthPage({ mode, title }: { mode: "login" | "register" | "reset"; title: string }) {
  if (mode !== "reset" && (await getCurrentUser())) redirect("/dashboard");
  return (
    <div className="container-x max-w-md py-6 sm:py-12">
      <div className="card">
        <h1 className="mb-5 text-2xl font-extrabold">{title}</h1>
        <AuthForm mode={mode} sms={!!smsConfig()} />
      </div>
    </div>
  );
}
