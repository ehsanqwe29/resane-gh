"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { api } from "./api-client";

type Mode = "login" | "register" | "reset";

export function AuthForm({ mode, sms }: { mode: Mode; sms: boolean }) {
  const [useCode, setUseCode] = useState(false);
  const [v, setV] = useState({ fullName: "", mobile: "", password: "", code: "" });
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const needsCode = mode === "reset" || (mode === "register" && sms) || (mode === "login" && useCode);
  const needsPassword = !(mode === "login" && useCode);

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
        inputMode={name === "mobile" ? "tel" : name === "code" ? "numeric" : undefined}
        className="input"
        value={v[name]}
        onChange={(e) => setV({ ...v, [name]: e.target.value })}
      />
    </div>
  );

  async function sendCode() {
    setMsg(null);
    try {
      const res = await api<{ message: string }>("/api/auth/otp", "POST", {
        mobile: v.mobile,
        purpose: mode === "register" ? "register" : mode === "reset" ? "reset" : "login",
      });
      setMsg({ ok: true, text: res.message });
    } catch (err) {
      setMsg({ ok: false, text: (err as Error).message });
    }
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      const body = {
        mobile: v.mobile,
        ...(mode === "register" ? { fullName: v.fullName } : {}),
        ...(needsPassword ? { password: v.password } : {}),
        ...(needsCode ? { code: v.code } : {}),
      };
      const res = await api<{ redirect: string }>(`/api/auth/${mode}`, "POST", body);
      window.location.assign(res.redirect);
    } catch (err) {
      setMsg({ ok: false, text: (err as Error).message });
      setBusy(false);
    }
  }

  if (mode === "reset" && !sms) {
    return <p className="text-sm leading-7">سرویس پیامک هنوز پیکربندی نشده است. برای بازنشانی گذرواژه با مدیر سامانه تماس بگیرید.</p>;
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      {mode === "register" && field("fullName", "نام و نام خانوادگی", "text", "name")}
      {field("mobile", "شماره موبایل", "tel", "tel")}
      {needsCode && (
        <div className="grid grid-cols-1 gap-2 sm:flex sm:items-end">
          <div className="flex-1">{field("code", "کد تأیید", "text", "one-time-code")}</div>
          <button type="button" className="btn-ghost w-full sm:w-auto" onClick={sendCode} disabled={!v.mobile}>دریافت کد</button>
        </div>
      )}
      {needsPassword &&
        field("password", mode === "reset" ? "گذرواژه جدید" : "گذرواژه", "password", mode === "login" ? "current-password" : "new-password")}
      {mode !== "login" && <p className="text-xs text-ink/60">حداقل ۱۰ نویسه و دارای حداقل یک حرف یا نماد.</p>}
      {msg && <p role="alert" className={`text-sm ${msg.ok ? "text-teal" : "text-rose-700"}`}>{msg.text}</p>}
      <button className="btn w-full" disabled={busy}>
        {mode === "login" ? "ورود" : mode === "register" ? "ثبت‌نام" : "تغییر گذرواژه"}
      </button>
      <div className="flex flex-wrap justify-between gap-3 text-sm text-teal [&_a]:min-h-11 [&_a]:content-center">
        {mode === "login" && sms && (
          <button type="button" className="cursor-pointer" onClick={() => setUseCode(!useCode)}>
            {useCode ? "ورود با گذرواژه" : "ورود با کد پیامکی"}
          </button>
        )}
        {mode === "login" && <Link href="/forgot">فراموشی گذرواژه</Link>}
        {mode !== "register" ? <Link href="/register">ثبت‌نام</Link> : <Link href="/login">حساب دارم؛ ورود</Link>}
      </div>
    </form>
  );
}
