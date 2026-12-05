"use client";

import Alert from "@mui/material/Alert";
import Autocomplete from "@mui/material/Autocomplete";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import useMediaQuery from "@mui/material/useMediaQuery";
import { useTheme } from "@mui/material/styles";
import { useState, type FormEvent } from "react";
import { TaskStatus } from "@/generated/prisma/enums";
import { useProjects } from "@/modules/projects/ui/hooks/useProjects";
import { TagChip } from "@/modules/tags/ui/components/TagChip";
import { useTags } from "@/modules/tags/ui/hooks/useTags";
import { formErrorsFromApi, fromZodError, type FormFieldErrors } from "@/shared/lib/form-errors";
import { useNotify } from "@/shared/ui/NotificationProvider";
import { DEFAULT_PRIORITY_VALUE } from "../../domain/priority";
import { TASK_STATUS_LABEL, TASK_STATUS_ORDER } from "../../domain/task.labels";
import { TASK_DESCRIPTION_MAX_LENGTH, createTaskSchema } from "../../domain/task.schemas";
import type { TaskDto } from "../../domain/task.types";
import { useCreateTask, usePriorities, useUpdateTask } from "../hooks/useTasks";

interface TaskFormDialogProps {
  open: boolean;
  onClose: () => void;
  /** Tarea a editar; si falta, el diálogo crea una nueva. */
  task?: TaskDto;
  /** Proyecto preseleccionado al crear (p. ej. el filtro activo). */
  defaultProjectId?: string;
}

/** Crear o editar una tarea con todos sus campos (RF-20 a RF-23, RF-31). */
export function TaskFormDialog({ open, ...props }: TaskFormDialogProps) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));
  return (
    <Dialog open={open} onClose={props.onClose} maxWidth="sm" fullWidth fullScreen={isMobile}>
      {open && <TaskForm {...props} />}
    </Dialog>
  );
}

interface FormValues {
  title: string;
  description: string;
  projectId: string;
  status: TaskStatus;
  priorityId: string;
  dueDate: string;
  tagIds: string[];
}

function TaskForm({ task, defaultProjectId, onClose }: Omit<TaskFormDialogProps, "open">) {
  const notify = useNotify();
  const projects = useProjects().data ?? [];
  const tags = useTags().data ?? [];
  const priorities = usePriorities().data ?? [];
  const createTask = useCreateTask();
  const updateTask = useUpdateTask();
  const isPending = createTask.isPending || updateTask.isPending;

  const defaultPriorityId = priorities.find((p) => p.value === DEFAULT_PRIORITY_VALUE)?.id;
  const [values, setValues] = useState<FormValues>({
    title: task?.title ?? "",
    description: task?.description ?? "",
    projectId: task?.project.id ?? defaultProjectId ?? projects[0]?.id ?? "",
    status: task?.status ?? TaskStatus.TODO,
    priorityId: String(task?.priority.id ?? defaultPriorityId ?? ""),
    dueDate: task?.dueDate ?? "",
    tagIds: task?.tags.map((tag) => tag.id) ?? [],
  });
  const [fieldErrors, setFieldErrors] = useState<FormFieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const set = <K extends keyof FormValues>(key: K, value: FormValues[K]) =>
    setValues((current) => ({ ...current, [key]: value }));

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = createTaskSchema.safeParse({
      title: values.title,
      description: values.description,
      projectId: values.projectId,
      status: values.status,
      priorityId: values.priorityId ? Number(values.priorityId) : undefined,
      dueDate: values.dueDate || null,
      tagIds: values.tagIds,
    });
    if (!parsed.success) {
      setFieldErrors(fromZodError(parsed.error));
      return;
    }
    setFieldErrors({});
    setFormError(null);
    try {
      if (task) {
        await updateTask.mutateAsync({ id: task.id, input: parsed.data });
        notify.success("Tarea actualizada");
      } else {
        await createTask.mutateAsync(parsed.data);
        notify.success("Tarea creada");
      }
      onClose();
    } catch (error) {
      const errors = formErrorsFromApi(error);
      setFieldErrors(errors.fieldErrors);
      setFormError(errors.formError);
    }
  }

  const selectedTags = tags.filter((tag) => values.tagIds.includes(tag.id));

  return (
    <form noValidate onSubmit={handleSubmit}>
      <DialogTitle>{task ? "Editar tarea" : "Nueva tarea"}</DialogTitle>
      <DialogContent>
        <Stack spacing={2.5} sx={{ pt: 1 }}>
          {formError && <Alert severity="error">{formError}</Alert>}
          <TextField
            label="Título"
            autoFocus
            required
            value={values.title}
            onChange={(event) => set("title", event.target.value)}
            error={Boolean(fieldErrors.title)}
            helperText={fieldErrors.title}
          />
          <TextField
            label="Descripción"
            multiline
            minRows={3}
            value={values.description}
            onChange={(event) => set("description", event.target.value)}
            error={Boolean(fieldErrors.description)}
            helperText={
              fieldErrors.description ??
              `Opcional, máximo ${TASK_DESCRIPTION_MAX_LENGTH} caracteres`
            }
          />
          <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
            <TextField
              select
              fullWidth
              label="Proyecto"
              required
              value={values.projectId}
              onChange={(event) => set("projectId", event.target.value)}
              error={Boolean(fieldErrors.projectId)}
              helperText={fieldErrors.projectId}
            >
              {projects.map((project) => (
                <MenuItem key={project.id} value={project.id}>
                  {project.name}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              select
              fullWidth
              label="Estado"
              value={values.status}
              onChange={(event) => set("status", event.target.value as TaskStatus)}
            >
              {TASK_STATUS_ORDER.map((status) => (
                <MenuItem key={status} value={status}>
                  {TASK_STATUS_LABEL[status]}
                </MenuItem>
              ))}
            </TextField>
          </Stack>
          <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
            <TextField
              select
              fullWidth
              label="Prioridad"
              value={values.priorityId}
              onChange={(event) => set("priorityId", event.target.value)}
              error={Boolean(fieldErrors.priorityId)}
              helperText={fieldErrors.priorityId}
            >
              {priorities.map((priority) => (
                <MenuItem key={priority.id} value={String(priority.id)}>
                  {priority.label}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              fullWidth
              type="date"
              label="Fecha límite"
              value={values.dueDate}
              onChange={(event) => set("dueDate", event.target.value)}
              error={Boolean(fieldErrors.dueDate)}
              helperText={fieldErrors.dueDate ?? "Opcional"}
              slotProps={{ inputLabel: { shrink: true } }}
            />
          </Stack>
          <Autocomplete
            multiple
            options={tags}
            value={selectedTags}
            onChange={(_event, selected) =>
              set(
                "tagIds",
                selected.map((tag) => tag.id),
              )
            }
            getOptionLabel={(tag) => tag.name}
            isOptionEqualToValue={(option, value) => option.id === value.id}
            noOptionsText="No hay etiquetas: créalas en la sección Etiquetas"
            renderValue={(selected, getItemProps) =>
              selected.map((tag, index) => {
                const { key, ...itemProps } = getItemProps({ index });
                return <TagChip key={key} name={tag.name} color={tag.color} {...itemProps} />;
              })
            }
            renderInput={(params) => (
              <TextField
                {...params}
                label="Etiquetas"
                error={Boolean(fieldErrors.tagIds)}
                helperText={fieldErrors.tagIds}
              />
            )}
          />
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose} disabled={isPending}>
          Cancelar
        </Button>
        <Button type="submit" variant="contained" loading={isPending}>
          {task ? "Guardar" : "Crear tarea"}
        </Button>
      </DialogActions>
    </form>
  );
}
