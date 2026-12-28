"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { api } from "./api-client";

type Mode = "login" | "register" | "reset";

const TEST_ACCOUNTS = [
  { label: "شرکت‌کننده", mobile: "09120000004", password: "user123" },
  { label: "دبیرخانه", mobile: "09120000002", password: "secretary123" },
  { label: "داور", mobile: "09120000003", password: "judge123" },
  { label: "مدیر", mobile: "09120000001", password: "admin123" },
];

export function AuthForm({ mode }: { mode: Mode }) {
  const [v, setV] = useState({ fullName: "", mobile: "", password: "" });
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const field = (name: keyof typeof v, label: string, type = "text", autoComplete?: string) => (
    <div>
      <label className="label" htmlFor={name}>{label}</label>
      <input
        id={name}
        name={name}
        type={type}
        required
        autoComplete={autoComplete}
        dir={name === "fullName" ? "rtl" : "ltr"}
        inputMode={name === "mobile" ? "tel" : undefined}
        className="input"
        value={v[name]}
        onChange={(e) => setV({ ...v, [name]: e.target.value })}
      />
    </div>
  );

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      const res = await api<{ redirect?: string; message?: string }>(`/api/auth/${mode}`, "POST", {
        mobile: v.mobile,
        ...(mode === "register" ? { fullName: v.fullName } : {}),
        ...(mode !== "reset" ? { password: v.password } : {}),
      });
      if (res.redirect) {
        window.location.assign(res.redirect);
        return;
      }
      setMsg({ ok: true, text: res.message ?? "عملیات نمایشی انجام شد." });
      setV({ fullName: "", mobile: "", password: "" });
    } catch (err) {
      setMsg({ ok: false, text: (err as Error).message });
    }
    setBusy(false);
  }

  return (
    <div className="space-y-5">
      <p className="rounded-lg bg-amber-50 p-3 text-xs leading-6 text-amber-900">
        این فرم نمایشی است؛ پیامک، ایمیل و سرویس بازیابی واقعی ارسال نمی‌شود.
      </p>
      {mode === "login" && (
        <div className="rounded-lg border border-ink/10 bg-paper p-3">
          <p className="mb-2 text-xs font-semibold text-ink/60">حساب‌های آزمایشی؛ برای پر کردن سریع:</p>
          <div className="flex flex-wrap gap-2">
            {TEST_ACCOUNTS.map((a) => (
              <button key={a.mobile} type="button" className="btn-ghost px-2 py-1 text-xs" onClick={() => setV({ ...v, mobile: a.mobile, password: a.password })}>
                {a.label}
              </button>
            ))}
          </div>
        </div>
      )}
      <form onSubmit={submit} className="space-y-4">
        {mode === "register" && field("fullName", "نام و نام خانوادگی", "text", "name")}
        {field("mobile", "شماره موبایل", "tel", "tel")}
        {mode !== "reset" && field("password", "گذرواژه", "password", mode === "login" ? "current-password" : "new-password")}
        {mode === "register" && <p className="text-xs text-ink/60">حداقل ۶ نویسه در نسخه نمایشی.</p>}
        {mode === "reset" && <p className="text-xs text-ink/60">در Demo هیچ کد یا ایمیلی ارسال نمی‌شود و رمز تغییر نمی‌کند.</p>}
        {msg && <p role="alert" className={`text-sm ${msg.ok ? "text-teal" : "text-rose-700"}`}>{msg.text}</p>}
        <button className="btn w-full" disabled={busy}>
          {busy ? "لطفاً صبر کنید…" : mode === "login" ? "ورود" : mode === "register" ? "ثبت‌نام نمایشی" : "درخواست بازیابی نمایشی"}
        </button>
        <div className="flex flex-wrap justify-between gap-2 text-sm text-teal">
          {mode === "login" && <Link href="/forgot">فراموشی گذرواژه</Link>}
          {mode !== "register" ? <Link href="/register">ثبت‌نام</Link> : <Link href="/login">حساب دارم؛ ورود</Link>}
        </div>
      </form>
    </div>
  );
}
