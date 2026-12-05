"use client";

import SearchIcon from "@mui/icons-material/Search";
import Button from "@mui/material/Button";
import FormControlLabel from "@mui/material/FormControlLabel";
import InputAdornment from "@mui/material/InputAdornment";
import MenuItem from "@mui/material/MenuItem";
import Paper from "@mui/material/Paper";
import Switch from "@mui/material/Switch";
import TextField from "@mui/material/TextField";
import Box from "@mui/material/Box";
import { useEffect, useState } from "react";
import type { TaskStatus } from "@/generated/prisma/enums";
import type { ProjectDto } from "@/modules/projects/domain/project.schemas";
import type { TagDto } from "@/modules/tags/domain/tag.schemas";
import type { PriorityDto } from "../../domain/priority";
import { countActiveFilters } from "../../domain/task.filters";
import {
  SORT_ORDER_LABEL,
  TASK_SORT_LABEL,
  TASK_STATUS_LABEL,
  TASK_STATUS_ORDER,
} from "../../domain/task.labels";
import { SortOrder, TaskSort, type TaskFilters } from "../../domain/task.schemas";

const SEARCH_DEBOUNCE_MS = 300;
const ALL = "";

interface TaskFiltersBarProps {
  filters: TaskFilters;
  onChange: (patch: Partial<TaskFilters>) => void;
  onClear: () => void;
  projects: ProjectDto[];
  tags: TagDto[];
  priorities: PriorityDto[];
}

/** Filtros, búsqueda y orden de la lista (RF-40 a RF-42). El estado vive en la URL. */
export function TaskFiltersBar({
  filters,
  onChange,
  onClear,
  projects,
  tags,
  priorities,
}: TaskFiltersBarProps) {
  const [search, setSearch] = useState(filters.q ?? "");

  // La búsqueda se aplica al dejar de escribir, no en cada tecla.
  useEffect(() => {
    if ((filters.q ?? "") === search.trim()) return;
    const timeout = setTimeout(
      () => onChange({ q: search.trim() || undefined }),
      SEARCH_DEBOUNCE_MS,
    );
    return () => clearTimeout(timeout);
  }, [search, filters.q, onChange]);

  const activeFilters = countActiveFilters(filters);
  const select = (value: string | number | undefined) =>
    value === undefined ? ALL : String(value);

  return (
    <Paper variant="outlined" sx={{ p: 2, mb: 2 }}>
      <Box
        sx={{
          display: "grid",
          gap: 2,
          gridTemplateColumns: { xs: "1fr", sm: "repeat(2, 1fr)", lg: "2fr repeat(4, 1fr)" },
        }}
      >
        <TextField
          size="small"
          label="Buscar"
          placeholder="Título o descripción"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon fontSize="small" />
                </InputAdornment>
              ),
            },
          }}
        />
        <TextField
          select
          size="small"
          label="Proyecto"
          value={select(filters.projectId)}
          onChange={(event) => onChange({ projectId: event.target.value || undefined })}
        >
          <MenuItem value={ALL}>Todos</MenuItem>
          {projects.map((project) => (
            <MenuItem key={project.id} value={project.id}>
              {project.name}
            </MenuItem>
          ))}
        </TextField>
        <TextField
          select
          size="small"
          label="Estado"
          value={select(filters.status)}
          onChange={(event) =>
            onChange({ status: (event.target.value || undefined) as TaskStatus | undefined })
          }
        >
          <MenuItem value={ALL}>Todos</MenuItem>
          {TASK_STATUS_ORDER.map((status) => (
            <MenuItem key={status} value={status}>
              {TASK_STATUS_LABEL[status]}
            </MenuItem>
          ))}
        </TextField>
        <TextField
          select
          size="small"
          label="Prioridad"
          value={select(filters.priorityId)}
          onChange={(event) =>
            onChange({ priorityId: event.target.value ? Number(event.target.value) : undefined })
          }
        >
          <MenuItem value={ALL}>Todas</MenuItem>
          {priorities.map((priority) => (
            <MenuItem key={priority.id} value={String(priority.id)}>
              {priority.label}
            </MenuItem>
          ))}
        </TextField>
        <TextField
          select
          size="small"
          label="Etiqueta"
          value={select(filters.tagId)}
          onChange={(event) => onChange({ tagId: event.target.value || undefined })}
        >
          <MenuItem value={ALL}>Todas</MenuItem>
          {tags.map((tag) => (
            <MenuItem key={tag.id} value={tag.id}>
              {tag.name}
            </MenuItem>
          ))}
        </TextField>
      </Box>

      <Box
        sx={{
          mt: 2,
          display: "flex",
          flexWrap: "wrap",
          gap: 2,
          alignItems: "center",
        }}
      >
        <FormControlLabel
          control={
            <Switch
              checked={filters.overdue ?? false}
              onChange={(event) => onChange({ overdue: event.target.checked || undefined })}
            />
          }
          label="Solo vencidas"
        />
        <Box sx={{ flexGrow: 1 }} />
        <TextField
          select
          size="small"
          label="Ordenar por"
          value={filters.sort}
          onChange={(event) => onChange({ sort: event.target.value as TaskSort })}
          sx={{ minWidth: 180 }}
        >
          {[TaskSort.CREATED_AT, TaskSort.DUE_DATE, TaskSort.PRIORITY].map((sort) => (
            <MenuItem key={sort} value={sort}>
              {TASK_SORT_LABEL[sort]}
            </MenuItem>
          ))}
        </TextField>
        <TextField
          select
          size="small"
          label="Sentido"
          value={filters.order}
          onChange={(event) => onChange({ order: event.target.value as SortOrder })}
          sx={{ minWidth: 140 }}
        >
          {Object.values(SortOrder).map((order) => (
            <MenuItem key={order} value={order}>
              {SORT_ORDER_LABEL[order]}
            </MenuItem>
          ))}
        </TextField>
        <Button
          onClick={() => {
            setSearch("");
            onClear();
          }}
          disabled={activeFilters === 0}
        >
          Limpiar filtros{activeFilters > 0 && ` (${activeFilters})`}
        </Button>
      </Box>
    </Paper>
  );
}
