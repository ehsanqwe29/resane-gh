"use client";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <div className="container-x py-16 text-center sm:py-24">
      <h1 className="text-2xl font-extrabold">خطایی رخ داد</h1>
      <p className="my-4 text-ink/70">لطفاً دوباره تلاش کنید.</p>
      <button className="btn w-full sm:w-auto" onClick={reset}>تلاش مجدد</button>
    </div>
  );
}
