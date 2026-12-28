"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";

export type NavLink = [href: string, label: string];

const FOCUSABLE = 'a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])';

function Icon({ name, className }: { name: string; className?: string }) {
  const props = {
    viewBox: "0 0 24 24",
    className,
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": true,
  } as const;
  switch (name) {
    case "home":
      return (
        <svg {...props}>
          <path d="M3 10.5 12 3l9 7.5" />
          <path d="M5 9.5V21h14V9.5" />
          <path d="M9.5 21v-6h5v6" />
        </svg>
      );
    case "festival":
      return (
        <svg {...props}>
          <path d="M5 21V4" />
          <path d="M5 4.5h11l-2 3.75 2 3.75H5" />
        </svg>
      );
    case "news":
      return (
        <svg {...props}>
          <path d="M4 6h12v13a2 2 0 0 0 2 2H6a2 2 0 0 1-2-2V6Z" />
          <path d="M16 9h3v9a2 2 0 0 1-2 2" />
          <path d="M7.5 10h5M7.5 13.5h5M7.5 17h3" />
        </svg>
      );
    case "bell":
      return (
        <svg {...props}>
          <path d="M6 9.5a6 6 0 1 1 12 0c0 4.5 1.8 5.7 1.8 5.7H4.2S6 14 6 9.5" />
          <path d="M10 19a2 2 0 0 0 4 0" />
        </svg>
      );
    default:
      return (
        <svg {...props}>
          <circle cx="12" cy="8" r="3.6" />
          <path d="M4.5 20.5c1.4-3.6 4.4-5 7.5-5s6.1 1.4 7.5 5" />
        </svg>
      );
  }
}

export type BottomItem = { href: string; label: string; icon: "home" | "festival" | "news" | "bell" | "user" };

/**
 * Mobile navigation: an animated panel with a dimmed overlay.
 * Closes on overlay tap, the close button, Escape and after every link click / route change.
 * The panel stays mounted and is hidden with CSS + `inert` when closed, so the
 * exit transition runs smoothly and hidden links never enter the tab order.
 */
export function MobileNav({
  links,
  account,
  siteName,
  badge,
}: {
  links: NavLink[];
  account: ReactNode;
  siteName: string;
  badge?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const panelRef = useRef<HTMLDivElement>(null);

  // Selecting any link navigates: close the menu automatically.
  // State is adjusted during render (React's "previous render" pattern)
  // instead of in an effect, to avoid cascading re-renders.
  const [prevPathname, setPrevPathname] = useState(pathname);
  if (pathname !== prevPathname) {
    setPrevPathname(pathname);
    setOpen(false);
  }

  // If the viewport grows to desktop size while open, close the menu.
  useEffect(() => {
    const query = window.matchMedia("(min-width: 1024px)");
    const onChange = (event: MediaQueryListEvent) => {
      if (event.matches) setOpen(false);
    };
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    if (!open) return;
    const root = document.documentElement;
    const previousOverflow = root.style.overflow;
    const previousFocus = document.activeElement as HTMLElement | null;
    root.style.overflow = "hidden";

    const panel = panelRef.current;
    const focusables = panel
      ? Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((el) => el.getAttribute("aria-hidden") !== "true")
      : [];
    (focusables[0] ?? panel)?.focus();

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        setOpen(false);
        return;
      }
      if (event.key !== "Tab" || !panel) return;
      const items = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE));
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", onKeyDown);
    return () => {
      root.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
      previousFocus?.focus?.();
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-controls="mobile-menu"
        aria-label={open ? "بستن منو" : "باز کردن منو"}
        className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-xl border border-ink/15 bg-white text-ink transition hover:bg-ink/5 lg:hidden"
      >
        <span aria-hidden className="relative block h-4 w-5">
          <span
            className={`absolute inset-x-0 top-0 h-0.5 rounded-full bg-current transition-transform duration-200 ${
              open ? "top-1/2 -translate-y-1/2 rotate-45" : ""
            }`}
          />
          <span
            className={`absolute inset-x-0 top-1/2 h-0.5 -translate-y-1/2 rounded-full bg-current transition-opacity duration-200 ${
              open ? "opacity-0" : ""
            }`}
          />
          <span
            className={`absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-current transition-transform duration-200 ${
              open ? "bottom-1/2 translate-y-1/2 -rotate-45" : ""
            }`}
          />
        </span>
      </button>

      <div
        id="mobile-menu"
        role="dialog"
        aria-modal="true"
        aria-label="منو"
        aria-hidden={!open}
        inert={!open}
        className={`fixed inset-0 z-50 transition-[visibility] duration-300 lg:hidden ${
          open ? "visible" : "invisible"
        }`}
      >
        <div
          aria-hidden
          onClick={() => setOpen(false)}
          className={`absolute inset-0 bg-ink/45 transition-opacity duration-300 ${open ? "opacity-100" : "opacity-0"}`}
        />
        <div
          ref={panelRef}
          className={`absolute inset-x-0 top-0 max-h-[88dvh] overflow-y-auto overscroll-contain rounded-b-3xl bg-white shadow-2xl transition-transform duration-300 ease-out ${
            open ? "translate-y-0" : "-translate-y-full"
          }`}
        >
          <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-ink/10 bg-white py-2.5">
            <span className="flex min-w-0 items-center gap-2 font-extrabold">
              <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-xl bg-ink text-saffron">
                ✦
              </span>
              <span className="truncate">{siteName}</span>
              {badge}
            </span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="بستن منو"
              className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-xl bg-ink text-white transition hover:bg-ink-soft"
            >
              <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </div>

          <nav aria-label="منوی موبایل" className="grid gap-1 px-4 py-4 sm:px-6">
            {links.map(([href, label]) => {
              const active = href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? "page" : undefined}
                  onClick={() => setOpen(false)}
                  className={`flex min-h-12 items-center justify-between gap-3 rounded-xl px-4 text-base font-semibold transition ${
                    active ? "bg-ink text-white" : "text-ink hover:bg-ink/5"
                  }`}
                >
                  {label}
                  <span aria-hidden className={active ? "text-saffron" : "text-ink/25"}>
                    ←
                  </span>
                </Link>
              );
            })}
          </nav>

          <div className="flex flex-col gap-2 border-t border-ink/10 px-4 py-4 sm:px-6 [&>*]:w-full">{account}</div>
        </div>
      </div>
    </>
  );
}

/** Fixed quick-access bar shown only on small screens. */
export function BottomNav({ items }: { items: BottomItem[] }) {
  const pathname = usePathname();
  return (
    <nav
      aria-label="ناوبری سریع"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-ink/10 bg-white/95 backdrop-blur lg:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <div className="grid grid-cols-5">
        {items.map((item) => {
          const active = item.href === "/" ? pathname === "/" : pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`flex min-h-14 flex-col items-center justify-center gap-1 py-1.5 text-[11px] font-semibold transition ${
                active ? "text-teal" : "text-ink/45 hover:text-ink"
              }`}
            >
              <Icon name={item.icon} className="size-5" />
              {item.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
