import Link from "next/link";

export default function Forbidden() {
  return (
    <div className="container-x py-16 text-center sm:py-20">
      <h1 className="text-2xl font-extrabold">دسترسی مجاز نیست</h1>
      <p className="my-4 text-ink/70">حساب شما اجازه مشاهده این بخش را ندارد.</p>
      <Link href="/" className="btn w-full sm:w-auto">بازگشت به خانه</Link>
    </div>
  );
}
