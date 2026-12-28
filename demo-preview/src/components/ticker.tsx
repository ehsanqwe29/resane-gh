import Link from "next/link";
import type { CSSProperties } from "react";

export function Ticker({ items, seconds }: { items: { id: number; title: string; linkUrl: string | null }[]; seconds: number }) {
  if (!items.length) return null;
  return (
    <div className="flex items-stretch border-b border-ink/10 bg-white text-xs sm:text-sm">
      <span className="z-10 shrink-0 bg-saffron px-2.5 py-2 font-bold sm:px-5">تازه‌ها</span>
      <div className="flex-1 overflow-hidden" role="region" aria-label="نوار خبر نمایشی">
        <div className="ticker-track flex" style={{ "--ticker-seconds": `${seconds}s` } as CSSProperties}>
          {[0, 1].map((copy) => (
            <ul key={copy} aria-hidden={copy === 1} className="flex min-w-1/2 shrink-0 items-center gap-10 px-5 py-2">
              {items.map((a) => (
                <li key={a.id} className="whitespace-nowrap">
                  <span className="ms-0 me-2 text-teal">◆</span>
                  <Link href={a.linkUrl || `/announcements#a-${a.id}`} tabIndex={copy === 1 ? -1 : 0} className="hover:underline">{a.title}</Link>
                </li>
              ))}
            </ul>
          ))}
        </div>
      </div>
    </div>
  );
}
