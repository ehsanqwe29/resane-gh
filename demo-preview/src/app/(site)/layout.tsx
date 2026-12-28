import type { ReactNode } from "react";
import { SiteFooter, SiteHeader } from "@/components/site-header";

export default function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col pb-bottom-nav lg:pb-0">
      <a
        href="#main"
        className="sr-only z-50 rounded-xl bg-ink px-4 py-3 text-white focus:not-sr-only focus:absolute focus:top-3 focus:start-3"
      >
        پرش به محتوا
      </a>
      <SiteHeader />
      <main id="main" className="flex-1">{children}</main>
      <SiteFooter />
    </div>
  );
}
