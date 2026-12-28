import { AuthForm } from "@/components/auth-forms";

export default function ForgotPage() {
  return (
    <div className="container-x max-w-md py-12">
      <div className="card">
        <h1 className="mb-2 text-2xl font-extrabold">بازیابی گذرواژه (نمایشی)</h1>
        <p className="mb-5 text-sm text-ink/60">هیچ کد یا ایمیلی ارسال نمی‌شود.</p>
        <AuthForm mode="reset" />
      </div>
    </div>
  );
}
