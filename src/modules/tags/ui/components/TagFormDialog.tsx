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
import { createTagSchema, type TagDto } from "../../domain/tag.schemas";
import { useCreateTag, useUpdateTag } from "../hooks/useTags";

interface TagFormDialogProps {
  open: boolean;
  onClose: () => void;
  /** Etiqueta a editar; si falta, el diálogo crea una nueva. */
  tag?: TagDto;
}

/** Crear o renombrar una etiqueta (RF-30). */
export function TagFormDialog({ open, onClose, tag }: TagFormDialogProps) {
  return (
    <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth>
      {open && <TagForm tag={tag} onClose={onClose} />}
    </Dialog>
  );
}

function TagForm({ tag, onClose }: Omit<TagFormDialogProps, "open">) {
  const notify = useNotify();
  const createTag = useCreateTag();
  const updateTag = useUpdateTag();
  const [values, setValues] = useState({
    name: tag?.name ?? "",
    color: tag?.color ?? brandColors.secondary,
  });
  const [fieldErrors, setFieldErrors] = useState<FormFieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const isPending = createTag.isPending || updateTag.isPending;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = createTagSchema.safeParse(values);
    if (!parsed.success) {
      setFieldErrors(fromZodError(parsed.error));
      return;
    }
    setFieldErrors({});
    setFormError(null);
    try {
      if (tag) {
        await updateTag.mutateAsync({ id: tag.id, input: parsed.data });
        notify.success("Etiqueta actualizada");
      } else {
        await createTag.mutateAsync(parsed.data);
        notify.success("Etiqueta creada");
      }
      onClose();
    } catch (error) {
      const errors = formErrorsFromApi(error, { [ErrorCode.TAG_NAME_TAKEN]: "name" });
      setFieldErrors(errors.fieldErrors);
      setFormError(errors.formError);
    }
  }

  return (
    <form noValidate onSubmit={handleSubmit}>
      <DialogTitle>{tag ? "Editar etiqueta" : "Nueva etiqueta"}</DialogTitle>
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
          {tag ? "Guardar" : "Crear etiqueta"}
        </Button>
      </DialogActions>
    </form>
  );
}
