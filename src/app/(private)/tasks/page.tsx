import Skeleton from "@mui/material/Skeleton";
import type { Metadata } from "next";
import { Suspense } from "react";
import { TasksView } from "@/modules/tasks/ui/components/TasksView";

export const metadata: Metadata = { title: "Tareas · TaskFlow" };

export default function TasksPage() {
  return (
    // Los filtros se leen de la URL (useSearchParams), un dato de la petición: va en Suspense.
    <Suspense fallback={<Skeleton variant="rounded" height={240} />}>
      <TasksView />
    </Suspense>
  );
}
