"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { NavLink } from "./mobile-nav";

/** Horizontal, scrollable section navigation on mobile; vertical list on desktop. */
export function PanelNav({ items }: { items: NavLink[] }) {
  const pathname = usePathname();
  return (
    <nav
      aria-label="پنل"
      className="no-scrollbar -mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:-mx-6 sm:px-6 lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0"
    >
      {items.map(([href, label]) => {
        const active = pathname === href;
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`flex min-h-11 shrink-0 items-center rounded-xl border px-3.5 text-sm font-medium whitespace-nowrap transition ${
              active ? "border-ink bg-ink text-white" : "border-ink/10 bg-white text-ink hover:bg-ink/5"
            }`}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
