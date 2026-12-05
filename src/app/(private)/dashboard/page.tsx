import type { Metadata } from "next";
import { DashboardView } from "@/modules/stats/ui/components/DashboardView";

export const metadata: Metadata = { title: "Dashboard · TaskFlow" };

export default function DashboardPage() {
  return <DashboardView />;
}
