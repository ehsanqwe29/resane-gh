"use client";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="container-x grid min-h-screen place-items-center py-16">
      <div className="card max-w-md space-y-4 text-center">
        <h1 className="text-2xl font-extrabold">خطای نمایشی</h1>
        <p className="text-sm leading-7 text-ink/60">مشکلی در رندر این صفحه رخ داد. داده‌های اصلی پروژه دست‌نخورده‌اند.</p>
        <button className="btn" onClick={reset}>تلاش دوباره</button>
      </div>
    </main>
  );
}
