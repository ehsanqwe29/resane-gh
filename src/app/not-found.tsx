import Link from "next/link";

export default function NotFound() {
  return (
    <div className="container-x py-16 text-center sm:py-24">
      <h1 className="text-2xl font-extrabold">صفحه پیدا نشد</h1>
      <p className="my-4 text-ink/70">نشانی واردشده وجود ندارد یا به آن دسترسی ندارید.</p>
      <Link href="/" className="btn w-full sm:w-auto">بازگشت به خانه</Link>
    </div>
  );
}
