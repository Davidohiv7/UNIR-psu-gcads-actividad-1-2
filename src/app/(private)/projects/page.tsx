import type { Metadata } from "next";
import { ProjectsView } from "@/modules/projects/ui/components/ProjectsView";

export const metadata: Metadata = { title: "Proyectos · TaskFlow" };

export default function ProjectsPage() {
  return <ProjectsView />;
}
