"use client";

import AddIcon from "@mui/icons-material/Add";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Skeleton from "@mui/material/Skeleton";
import { useState } from "react";
import { pluralize } from "@/shared/lib/format";
import { ConfirmDialog } from "@/shared/ui/ConfirmDialog";
import { useNotify } from "@/shared/ui/NotificationProvider";
import { PageHeader } from "@/shared/ui/PageHeader";
import { ErrorState } from "@/shared/ui/StateViews";
import type { ProjectDto } from "../../domain/project.schemas";
import { useDeleteProject, useProjects } from "../hooks/useProjects";
import { NoProjectsScreen } from "./NoProjectsScreen";
import { ProjectCard } from "./ProjectCard";
import { ProjectFormDialog } from "./ProjectFormDialog";

const SKELETON_CARDS = 3;
const GRID_COLUMNS = { xs: "1fr", sm: "repeat(2, 1fr)", lg: "repeat(3, 1fr)" };

/** Pantalla /projects (RF-10 a RF-12). */
export function ProjectsView() {
  const projectsQuery = useProjects();
  const deleteProject = useDeleteProject();
  const notify = useNotify();
  const [formState, setFormState] = useState<{ open: boolean; project?: ProjectDto }>({
    open: false,
  });
  const [toDelete, setToDelete] = useState<ProjectDto | null>(null);

  const projects = projectsQuery.data;
  const hasProjects = Boolean(projects && projects.length > 0);

  async function confirmDelete() {
    if (!toDelete) return;
    try {
      await deleteProject.mutateAsync(toDelete.id);
      notify.success("Proyecto eliminado");
    } catch {
      notify.error("No se pudo eliminar el proyecto");
    } finally {
      setToDelete(null);
    }
  }

  return (
    <>
      <PageHeader
        title="Proyectos"
        description="Organiza tus tareas en proyectos"
        actions={
          hasProjects && (
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={() => setFormState({ open: true })}
            >
              Nuevo proyecto
            </Button>
          )
        }
      />

      {projectsQuery.isPending && (
        <Box sx={{ display: "grid", gridTemplateColumns: GRID_COLUMNS, gap: 2 }}>
          {Array.from({ length: SKELETON_CARDS }, (_, index) => (
            <Skeleton key={index} variant="rounded" height={180} />
          ))}
        </Box>
      )}
      {projectsQuery.isError && <ErrorState onRetry={() => projectsQuery.refetch()} />}
      {projects && !hasProjects && <NoProjectsScreen />}
      {projects && hasProjects && (
        <Box sx={{ display: "grid", gridTemplateColumns: GRID_COLUMNS, gap: 2 }}>
          {projects.map((project) => (
            <ProjectCard
              key={project.id}
              project={project}
              onEdit={() => setFormState({ open: true, project })}
              onDelete={() => setToDelete(project)}
            />
          ))}
        </Box>
      )}

      <ProjectFormDialog
        open={formState.open}
        project={formState.project}
        onClose={() => setFormState({ open: false })}
      />
      <ConfirmDialog
        open={toDelete !== null}
        title="Eliminar proyecto"
        message={
          toDelete && (
            <>
              Se eliminará <strong>{toDelete.name}</strong>
              {toDelete.taskCount > 0 && <> y sus {pluralize(toDelete.taskCount, "tarea")}</>}. Esta
              acción no se puede deshacer.
            </>
          )
        }
        isPending={deleteProject.isPending}
        onConfirm={confirmDelete}
        onClose={() => setToDelete(null)}
      />
    </>
  );
}
