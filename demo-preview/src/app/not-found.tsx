import Link from "next/link";

export default function NotFound() {
  return (
    <main className="container-x grid min-h-screen place-items-center py-16">
      <div className="card max-w-md space-y-4 text-center">
        <p className="text-5xl font-black text-saffron">404</p>
        <h1 className="text-2xl font-extrabold">صفحه پیدا نشد</h1>
        <p className="text-sm leading-7 text-ink/60">نشانی درخواستی در نسخه نمایشی وجود ندارد یا داده ساختگی آن حذف شده است.</p>
        <Link href="/" className="btn">بازگشت به صفحه نخست</Link>
      </div>
    </main>
  );
}
