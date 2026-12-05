"use client";

import AddIcon from "@mui/icons-material/Add";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import MenuItem from "@mui/material/MenuItem";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { NoProjectsScreen } from "@/modules/projects/ui/components/NoProjectsScreen";
import { useProjects } from "@/modules/projects/ui/hooks/useProjects";
import type { TaskDto } from "@/modules/tasks/domain/task.types";
import { TaskFormDialog } from "@/modules/tasks/ui/components/TaskFormDialog";
import { PageHeader } from "@/shared/ui/PageHeader";
import { ErrorState } from "@/shared/ui/StateViews";
import { useBoardColumns } from "../hooks/useBoard";
import { KanbanBoard } from "./KanbanBoard";

const PROJECT_PARAM = "projectId";
const ALL_PROJECTS = "";
const TITLE = "Tablero";
const DESCRIPTION = "Arrastra las tareas entre columnas para cambiar su estado";

/** Pantalla /board (RF-50 a RF-53). El proyecto elegido se guarda en la URL. */
export function BoardView() {
  const projectsQuery = useProjects();
  const projects = projectsQuery.data;

  if (projectsQuery.isError) return <ErrorState onRetry={() => projectsQuery.refetch()} />;
  if (!projects) return <Skeleton variant="rounded" height={320} />;
  if (projects.length === 0) {
    return (
      <>
        <PageHeader title={TITLE} description={DESCRIPTION} />
        <NoProjectsScreen />
      </>
    );
  }
  return <BoardScreen projects={projects} />;
}

function BoardScreen({ projects }: { projects: { id: string; name: string }[] }) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const requested = searchParams.get(PROJECT_PARAM) ?? undefined;
  // Un projectId que ya no existe (proyecto borrado, enlace antiguo) se ignora.
  const projectId = projects.some((project) => project.id === requested) ? requested : undefined;
  const board = useBoardColumns(projectId);
  const [formState, setFormState] = useState<{ open: boolean; task?: TaskDto }>({ open: false });

  function selectProject(id: string) {
    const params = new URLSearchParams(searchParams);
    if (id) params.set(PROJECT_PARAM, id);
    else params.delete(PROJECT_PARAM);
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }

  return (
    <>
      <PageHeader
        title={TITLE}
        description={DESCRIPTION}
        actions={
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => setFormState({ open: true })}
          >
            Nueva tarea
          </Button>
        }
      />
      <Stack direction="row" sx={{ mb: 2 }}>
        <TextField
          select
          size="small"
          label="Proyecto"
          value={projectId ?? ALL_PROJECTS}
          onChange={(event) => selectProject(event.target.value)}
          sx={{ minWidth: 220 }}
        >
          <MenuItem value={ALL_PROJECTS}>Todos los proyectos</MenuItem>
          {projects.map((project) => (
            <MenuItem key={project.id} value={project.id}>
              {project.name}
            </MenuItem>
          ))}
        </TextField>
      </Stack>

      {board.isError && <ErrorState onRetry={() => board.refetch()} />}
      {!board.isError && !board.columns && (
        <Box sx={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 2 }}>
          {[0, 1, 2].map((index) => (
            <Skeleton key={index} variant="rounded" height={320} />
          ))}
        </Box>
      )}
      {board.columns && (
        <KanbanBoard
          columns={board.columns}
          onOpenTask={(task) => setFormState({ open: true, task })}
        />
      )}

      <TaskFormDialog
        open={formState.open}
        task={formState.task}
        defaultProjectId={projectId}
        onClose={() => setFormState({ open: false })}
      />
    </>
  );
}
