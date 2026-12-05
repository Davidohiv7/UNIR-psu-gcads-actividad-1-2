"use client";

import AddIcon from "@mui/icons-material/Add";
import ChecklistOutlined from "@mui/icons-material/ChecklistOutlined";
import Button from "@mui/material/Button";
import LinearProgress from "@mui/material/LinearProgress";
import List from "@mui/material/List";
import Paper from "@mui/material/Paper";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { useState } from "react";
import { TaskStatus } from "@/generated/prisma/enums";
import { NoProjectsScreen } from "@/modules/projects/ui/components/NoProjectsScreen";
import { useProjects } from "@/modules/projects/ui/hooks/useProjects";
import { useTags } from "@/modules/tags/ui/hooks/useTags";
import { localDateOnly } from "@/shared/lib/date-only";
import { pluralize } from "@/shared/lib/format";
import { ConfirmDialog } from "@/shared/ui/ConfirmDialog";
import { useNotify } from "@/shared/ui/NotificationProvider";
import { PageHeader } from "@/shared/ui/PageHeader";
import { EmptyState, ErrorState } from "@/shared/ui/StateViews";
import { countActiveFilters } from "../../domain/task.filters";
import type { TaskDto } from "../../domain/task.types";
import { useTaskFilters } from "../hooks/useTaskFilters";
import { useDeleteTask, usePriorities, useTasks, useUpdateTask } from "../hooks/useTasks";
import { TaskFiltersBar } from "./TaskFiltersBar";
import { TaskFormDialog } from "./TaskFormDialog";
import { TaskListItem } from "./TaskListItem";

const SKELETON_ROWS = 5;

/** Pantalla /tasks: lista con filtros en la URL (RF-40 a RF-43) y CRUD de tareas. */
export function TasksView() {
  const projectsQuery = useProjects();
  const projects = projectsQuery.data;

  if (projectsQuery.isError) {
    return <ErrorState onRetry={() => projectsQuery.refetch()} />;
  }
  if (!projects) {
    return <Skeleton variant="rounded" height={240} />;
  }
  if (projects.length === 0) {
    return (
      <>
        <PageHeader title="Tareas" description="Todas tus tareas, con filtros y búsqueda" />
        <NoProjectsScreen />
      </>
    );
  }
  return <TaskListScreen />;
}

function TaskListScreen() {
  const { filters, setFilters, clearFilters } = useTaskFilters();
  const tasksQuery = useTasks(filters);
  const projects = useProjects().data ?? [];
  const tags = useTags().data ?? [];
  const priorities = usePriorities().data ?? [];
  const updateTask = useUpdateTask();
  const deleteTask = useDeleteTask();
  const notify = useNotify();
  const [formState, setFormState] = useState<{ open: boolean; task?: TaskDto }>({ open: false });
  const [toDelete, setToDelete] = useState<TaskDto | null>(null);
  const today = localDateOnly();
  const tasks = tasksQuery.data;

  async function toggleDone(task: TaskDto) {
    const status = task.status === TaskStatus.DONE ? TaskStatus.TODO : TaskStatus.DONE;
    try {
      await updateTask.mutateAsync({ id: task.id, input: { status } });
    } catch {
      notify.error("No se pudo actualizar la tarea");
    }
  }

  async function confirmDelete() {
    if (!toDelete) return;
    try {
      await deleteTask.mutateAsync(toDelete.id);
      notify.success("Tarea eliminada");
    } catch {
      notify.error("No se pudo eliminar la tarea");
    } finally {
      setToDelete(null);
    }
  }

  const hasActiveFilters = countActiveFilters(filters) > 0;

  return (
    <>
      <PageHeader
        title="Tareas"
        description="Todas tus tareas, con filtros y búsqueda"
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
      <TaskFiltersBar
        filters={filters}
        onChange={setFilters}
        onClear={clearFilters}
        projects={projects}
        tags={tags}
        priorities={priorities}
      />

      {tasksQuery.isPending && (
        <Stack spacing={1}>
          {Array.from({ length: SKELETON_ROWS }, (_, index) => (
            <Skeleton key={index} variant="rounded" height={72} />
          ))}
        </Stack>
      )}
      {tasksQuery.isError && <ErrorState onRetry={() => tasksQuery.refetch()} />}
      {tasks?.length === 0 &&
        (hasActiveFilters ? (
          <EmptyState
            icon={<ChecklistOutlined />}
            title="Ninguna tarea coincide con los filtros"
            action={<Button onClick={clearFilters}>Limpiar filtros</Button>}
          />
        ) : (
          <EmptyState
            icon={<ChecklistOutlined />}
            title="Aún no tienes tareas"
            description="Crea la primera y asígnale prioridad, fecha y etiquetas."
            action={
              <Button variant="outlined" onClick={() => setFormState({ open: true })}>
                Crear tarea
              </Button>
            }
          />
        ))}
      {tasks && tasks.length > 0 && (
        <>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
            {pluralize(tasks.length, "tarea")}
          </Typography>
          <Paper variant="outlined" sx={{ position: "relative", overflow: "hidden" }}>
            {tasksQuery.isFetching && (
              <LinearProgress sx={{ position: "absolute", top: 0, left: 0, right: 0 }} />
            )}
            <List disablePadding>
              {tasks.map((task, index) => (
                <TaskListItem
                  key={task.id}
                  task={task}
                  today={today}
                  divider={index < tasks.length - 1}
                  isToggling={updateTask.isPending && updateTask.variables?.id === task.id}
                  onToggleDone={() => toggleDone(task)}
                  onEdit={() => setFormState({ open: true, task })}
                  onDelete={() => setToDelete(task)}
                />
              ))}
            </List>
          </Paper>
        </>
      )}

      <TaskFormDialog
        open={formState.open}
        task={formState.task}
        defaultProjectId={filters.projectId}
        onClose={() => setFormState({ open: false })}
      />
      <ConfirmDialog
        open={toDelete !== null}
        title="Eliminar tarea"
        message={
          toDelete && (
            <>
              Se eliminará <strong>{toDelete.title}</strong>. Esta acción no se puede deshacer.
            </>
          )
        }
        isPending={deleteTask.isPending}
        onConfirm={confirmDelete}
        onClose={() => setToDelete(null)}
      />
    </>
  );
}
