"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type TouchEvent } from "react";

export type Slide = { id: number; slug: string; title: string; summary: string; image: string | null; date: string };

export function Slider({ slides, seconds }: { slides: Slide[]; seconds: number }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchStart = useRef<number | null>(null);
  const count = slides.length;
  const current = index % count;

  useEffect(() => {
    if (paused || count < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setIndex((i) => (i + 1) % count), seconds * 1000);
    return () => clearInterval(t);
  }, [paused, count, seconds]);

  return (
    <div
      className="relative overflow-hidden rounded-3xl bg-ink text-white shadow-lg"
      aria-roledescription="carousel"
      aria-label="اخبار ویژه"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      onTouchStart={(event: TouchEvent) => {
        touchStart.current = event.touches[0].clientX;
        setPaused(true);
      }}
      onTouchEnd={(event: TouchEvent) => {
        if (touchStart.current === null) return;
        const delta = event.changedTouches[0].clientX - touchStart.current;
        if (Math.abs(delta) > 40) setIndex((i) => (i + (delta < 0 ? 1 : -1) + count) % count);
        touchStart.current = null;
        setPaused(false);
      }}
    >
      <div className="relative h-72 [touch-action:pan-y] sm:h-80 lg:h-[26rem]">
        {slides.map((s, i) => (
          <div
            key={s.id}
            inert={i !== current}
            className={`absolute inset-0 transition-opacity duration-700 ${i === current ? "opacity-100" : "opacity-0"}`}
          >
            {s.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={`/api/media/${s.image}`} alt="" className="h-full w-full object-cover" />
            ) : (
              <div className="h-full w-full bg-gradient-to-br from-ink-soft via-ink to-teal" />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-ink/95 via-ink/50 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-5 pb-20 sm:p-10 sm:pb-20">
              <p className="mb-2 text-xs text-saffron">{s.date}</p>
              <h3 className="text-xl font-extrabold sm:text-3xl">
                <Link href={`/news/${s.slug}`} className="hover:underline">{s.title}</Link>
              </h3>
              <p className="mt-2 line-clamp-2 max-w-2xl text-sm text-white/80">{s.summary}</p>
            </div>
          </div>
        ))}
      </div>
      {count > 1 && (
        <div className="absolute inset-x-0 bottom-4 flex items-center justify-between px-5 sm:px-10">
          <div className="flex gap-2">
            {slides.map((s, i) => (
              <button
                key={s.id}
                aria-label={`اسلاید ${i + 1}`}
                aria-current={i === current}
                onClick={() => setIndex(i)}
                className={`h-2.5 cursor-pointer rounded-full transition-all ${i === current ? "w-8 bg-saffron" : "w-2.5 bg-white/40"}`}
              />
            ))}
          </div>
          <div className="flex gap-2">
            <button aria-label="قبلی" className="size-11 cursor-pointer rounded-full bg-white/15 hover:bg-white/30" onClick={() => setIndex((current - 1 + count) % count)}>‹</button>
            <button aria-label="بعدی" className="size-11 cursor-pointer rounded-full bg-white/15 hover:bg-white/30" onClick={() => setIndex((current + 1) % count)}>›</button>
          </div>
        </div>
      )}
    </div>
  );
}
