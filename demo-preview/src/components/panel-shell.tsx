import Link from "next/link";
import type { ReactNode } from "react";
import { SiteHeader } from "./site-header";

export function PanelShell({ children, nav }: { children: ReactNode; nav?: [string, string][] }) {
  return (
    <div className="min-h-screen">
      <SiteHeader />
      <div className={`container-x py-6 ${nav ? "gap-6 lg:grid lg:grid-cols-[13rem_minmax(0,1fr)]" : ""}`}>
        {nav && (
          <aside>
            <nav aria-label="پنل" className="mb-4 flex gap-2 overflow-x-auto pb-2 lg:flex-col lg:overflow-visible">
              {nav.map(([href, label]) => (
                <Link key={href} href={href} className="shrink-0 rounded-xl border border-ink/10 bg-white px-3 py-2 text-sm font-medium hover:bg-ink hover:text-white">
                  {label}
                </Link>
              ))}
            </nav>
          </aside>
        )}
        <main className="min-w-0">{children}</main>
      </div>
    </div>
  );
}
