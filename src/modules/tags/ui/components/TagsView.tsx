"use client";

import AddIcon from "@mui/icons-material/Add";
import DeleteOutlined from "@mui/icons-material/DeleteOutlined";
import EditOutlined from "@mui/icons-material/EditOutlined";
import LocalOfferOutlined from "@mui/icons-material/LocalOfferOutlined";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import List from "@mui/material/List";
import ListItem from "@mui/material/ListItem";
import ListItemText from "@mui/material/ListItemText";
import Paper from "@mui/material/Paper";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import Tooltip from "@mui/material/Tooltip";
import { useState } from "react";
import { pluralize } from "@/shared/lib/format";
import { ConfirmDialog } from "@/shared/ui/ConfirmDialog";
import { useNotify } from "@/shared/ui/NotificationProvider";
import { PageHeader } from "@/shared/ui/PageHeader";
import { EmptyState, ErrorState } from "@/shared/ui/StateViews";
import type { TagDto } from "../../domain/tag.schemas";
import { useDeleteTag, useTags } from "../hooks/useTags";
import { TagChip } from "./TagChip";
import { TagFormDialog } from "./TagFormDialog";

const SKELETON_ROWS = 4;

/** Pantalla /tags (RF-30). */
export function TagsView() {
  const tagsQuery = useTags();
  const deleteTag = useDeleteTag();
  const notify = useNotify();
  const [formState, setFormState] = useState<{ open: boolean; tag?: TagDto }>({ open: false });
  const [toDelete, setToDelete] = useState<TagDto | null>(null);
  const openCreate = () => setFormState({ open: true });

  async function confirmDelete() {
    if (!toDelete) return;
    try {
      await deleteTag.mutateAsync(toDelete.id);
      notify.success("Etiqueta eliminada");
    } catch {
      notify.error("No se pudo eliminar la etiqueta");
    } finally {
      setToDelete(null);
    }
  }

  const tags = tagsQuery.data;

  return (
    <>
      <PageHeader
        title="Etiquetas"
        description="Clasifica tus tareas con etiquetas"
        actions={
          <Button variant="contained" startIcon={<AddIcon />} onClick={openCreate}>
            Nueva etiqueta
          </Button>
        }
      />

      {tagsQuery.isPending && (
        <Stack spacing={1}>
          {Array.from({ length: SKELETON_ROWS }, (_, index) => (
            <Skeleton key={index} variant="rounded" height={56} />
          ))}
        </Stack>
      )}
      {tagsQuery.isError && <ErrorState onRetry={() => tagsQuery.refetch()} />}
      {tags?.length === 0 && (
        <EmptyState
          icon={<LocalOfferOutlined />}
          title="Aún no tienes etiquetas"
          description="Úsalas para clasificar tareas de distintos proyectos (urgente, reunión…)."
          action={
            <Button variant="outlined" onClick={openCreate}>
              Crear etiqueta
            </Button>
          }
        />
      )}
      {tags && tags.length > 0 && (
        <Paper variant="outlined">
          <List disablePadding>
            {tags.map((tag, index) => (
              <ListItem
                key={tag.id}
                divider={index < tags.length - 1}
                secondaryAction={
                  <Stack direction="row">
                    <Tooltip title="Editar">
                      <IconButton
                        onClick={() => setFormState({ open: true, tag })}
                        aria-label={`Editar ${tag.name}`}
                      >
                        <EditOutlined fontSize="small" />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="Eliminar">
                      <IconButton
                        onClick={() => setToDelete(tag)}
                        aria-label={`Eliminar ${tag.name}`}
                      >
                        <DeleteOutlined fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  </Stack>
                }
              >
                <ListItemText
                  primary={<TagChip name={tag.name} color={tag.color} />}
                  secondary={pluralize(tag.taskCount, "tarea")}
                  slotProps={{ secondary: { sx: { mt: 0.5 } } }}
                />
              </ListItem>
            ))}
          </List>
        </Paper>
      )}

      <TagFormDialog
        open={formState.open}
        tag={formState.tag}
        onClose={() => setFormState({ open: false })}
      />
      <ConfirmDialog
        open={toDelete !== null}
        title="Eliminar etiqueta"
        message={
          toDelete && (
            <>
              Se eliminará <strong>{toDelete.name}</strong>
              {toDelete.taskCount > 0 && (
                <> y se quitará de {pluralize(toDelete.taskCount, "tarea")}</>
              )}
              . Las tareas no se borran.
            </>
          )
        }
        isPending={deleteTag.isPending}
        onConfirm={confirmDelete}
        onClose={() => setToDelete(null)}
      />
    </>
  );
}
