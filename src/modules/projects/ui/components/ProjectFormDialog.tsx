"use client";

import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import { useState, type FormEvent } from "react";
import { ErrorCode } from "@/shared/lib/api-types";
import { formErrorsFromApi, fromZodError, type FormFieldErrors } from "@/shared/lib/form-errors";
import { brandColors } from "@/shared/theme/palette";
import { ColorPicker } from "@/shared/ui/ColorPicker";
import { useNotify } from "@/shared/ui/NotificationProvider";
import {
  PROJECT_DESCRIPTION_MAX_LENGTH,
  createProjectSchema,
  type ProjectDto,
} from "../../domain/project.schemas";
import { useCreateProject, useUpdateProject } from "../hooks/useProjects";

interface ProjectFormDialogProps {
  open: boolean;
  onClose: () => void;
  /** Proyecto a editar; si falta, el diálogo crea uno nuevo. */
  project?: ProjectDto;
}

/** Crear o editar un proyecto (RF-10, RF-12). */
export function ProjectFormDialog({ open, onClose, project }: ProjectFormDialogProps) {
  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      {/* El formulario se monta al abrir, así cada apertura parte de los valores actuales. */}
      {open && <ProjectForm project={project} onClose={onClose} />}
    </Dialog>
  );
}

function ProjectForm({ project, onClose }: Omit<ProjectFormDialogProps, "open">) {
  const notify = useNotify();
  const createProject = useCreateProject();
  const updateProject = useUpdateProject();
  const [values, setValues] = useState({
    name: project?.name ?? "",
    description: project?.description ?? "",
    color: project?.color ?? brandColors.primary,
  });
  const [fieldErrors, setFieldErrors] = useState<FormFieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const isPending = createProject.isPending || updateProject.isPending;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = createProjectSchema.safeParse(values);
    if (!parsed.success) {
      setFieldErrors(fromZodError(parsed.error));
      return;
    }
    setFieldErrors({});
    setFormError(null);
    try {
      if (project) {
        await updateProject.mutateAsync({ id: project.id, input: parsed.data });
        notify.success("Proyecto actualizado");
      } else {
        await createProject.mutateAsync(parsed.data);
        notify.success("Proyecto creado");
      }
      onClose();
    } catch (error) {
      const errors = formErrorsFromApi(error, { [ErrorCode.PROJECT_NAME_TAKEN]: "name" });
      setFieldErrors(errors.fieldErrors);
      setFormError(errors.formError);
    }
  }

  return (
    <form noValidate onSubmit={handleSubmit}>
      <DialogTitle>{project ? "Editar proyecto" : "Nuevo proyecto"}</DialogTitle>
      <DialogContent>
        <Stack spacing={2.5} sx={{ pt: 1 }}>
          {formError && <Alert severity="error">{formError}</Alert>}
          <TextField
            label="Nombre"
            autoFocus
            required
            value={values.name}
            onChange={(event) => setValues({ ...values, name: event.target.value })}
            error={Boolean(fieldErrors.name)}
            helperText={fieldErrors.name}
          />
          <TextField
            label="Descripción"
            multiline
            minRows={2}
            value={values.description}
            onChange={(event) => setValues({ ...values, description: event.target.value })}
            error={Boolean(fieldErrors.description)}
            helperText={
              fieldErrors.description ??
              `Opcional, máximo ${PROJECT_DESCRIPTION_MAX_LENGTH} caracteres`
            }
          />
          <ColorPicker
            value={values.color}
            onChange={(color) => setValues({ ...values, color })}
            error={fieldErrors.color}
          />
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose} disabled={isPending}>
          Cancelar
        </Button>
        <Button type="submit" variant="contained" loading={isPending}>
          {project ? "Guardar" : "Crear proyecto"}
        </Button>
      </DialogActions>
    </form>
  );
}
