import type { Metadata } from "next";
import { TagsView } from "@/modules/tags/ui/components/TagsView";

export const metadata: Metadata = { title: "Etiquetas · TaskFlow" };

export default function TagsPage() {
  return <TagsView />;
}
