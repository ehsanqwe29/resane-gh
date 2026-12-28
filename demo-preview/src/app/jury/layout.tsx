import type { ReactNode } from "react";
import { PanelShell } from "@/components/panel-shell";
import { requirePage } from "@/lib/auth";

export default async function JuryLayout({ children }: { children: ReactNode }) {
  await requirePage("evaluation.submit");
  return <PanelShell>{children}</PanelShell>;
}
