import type { ReactNode } from "react";
import { PanelNav } from "./panel-nav";
import { SiteHeader } from "./site-header";

export function PanelShell({ children, nav }: { children: ReactNode; nav?: [string, string][] }) {
  return (
    <div className="min-h-screen pb-bottom-nav lg:pb-0">
      <SiteHeader />
      <div className={`container-x py-4 sm:py-6 ${nav ? "gap-6 lg:grid lg:grid-cols-[13rem_minmax(0,1fr)]" : ""}`}>
        {nav && (
          <aside>
            <PanelNav items={nav} />
          </aside>
        )}
        <main className="min-w-0">{children}</main>
      </div>
    </div>
  );
}
