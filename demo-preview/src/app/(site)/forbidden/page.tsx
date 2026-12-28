import Link from "next/link";

export default function Forbidden() {
  return (
    <div className="container-x max-w-xl py-16 text-center">
      <div className="card space-y-4">
        <h1 className="text-2xl font-extrabold">دسترسی مجاز نیست</h1>
        <p className="text-sm text-ink/60">این حساب نمایشی مجوز لازم برای این بخش را ندارد.</p>
        <Link href="/dashboard" className="btn">بازگشت به آثار من</Link>
      </div>
    </div>
  );
}
