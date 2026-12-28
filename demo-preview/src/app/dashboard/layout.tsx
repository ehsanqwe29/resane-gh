import type { ReactNode } from "react";
import { PanelShell } from "@/components/panel-shell";
import { requirePage } from "@/lib/auth";

export default async function DashboardLayout({ children }: { children: ReactNode }) {
  await requirePage();
  return <PanelShell>{children}</PanelShell>;
}
