"use client";

import { useDroppable } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import Box from "@mui/material/Box";
import Chip from "@mui/material/Chip";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { TaskStatus } from "@/generated/prisma/enums";
import { TASK_STATUS_LABEL } from "@/modules/tasks/domain/task.labels";
import type { TaskDto } from "@/modules/tasks/domain/task.types";
import type { DateOnly } from "@/shared/lib/date-only";
import { neutral } from "@/shared/theme/palette";
import { KanbanCard } from "./KanbanCard";

/** Color de acento de cada columna (sin texto encima: se usan los colores de marca). */
const COLUMN_ACCENT: Record<TaskStatus, string> = {
  [TaskStatus.TODO]: neutral,
  [TaskStatus.IN_PROGRESS]: "primary.light",
  [TaskStatus.DONE]: "success.main",
};

interface KanbanColumnProps {
  status: TaskStatus;
  tasks: TaskDto[];
  today: DateOnly;
  onOpenTask: (task: TaskDto) => void;
}

/** Columna del tablero: zona donde soltar y lista ordenable de tarjetas. */
export function KanbanColumn({ status, tasks, today, onOpenTask }: KanbanColumnProps) {
  // La columna también es destino, para poder soltar en una columna vacía.
  const { setNodeRef, isOver } = useDroppable({ id: status });

  return (
    <Paper
      variant="outlined"
      component="section"
      aria-label={TASK_STATUS_LABEL[status]}
      sx={{
        display: "flex",
        flexDirection: "column",
        minHeight: 320,
        bgcolor: isOver ? "action.hover" : "background.paper",
        borderTop: 4,
        borderTopColor: COLUMN_ACCENT[status],
        transition: "background-color 120ms",
      }}
    >
      <Stack direction="row" spacing={1} sx={{ p: 1.5, alignItems: "center" }}>
        <Typography variant="subtitle1" component="h2" sx={{ fontWeight: 600 }}>
          {TASK_STATUS_LABEL[status]}
        </Typography>
        <Chip size="small" label={tasks.length} />
      </Stack>
      <SortableContext items={tasks.map((task) => task.id)} strategy={verticalListSortingStrategy}>
        <Box ref={setNodeRef} sx={{ flexGrow: 1, px: 1.5, pb: 1.5 }}>
          <Stack spacing={1}>
            {tasks.map((task) => (
              <KanbanCard key={task.id} task={task} today={today} onOpen={() => onOpenTask(task)} />
            ))}
          </Stack>
          {tasks.length === 0 && (
            <Box
              sx={{
                mt: 1,
                p: 2,
                border: 1,
                borderStyle: "dashed",
                borderColor: "divider",
                borderRadius: 1,
                textAlign: "center",
              }}
            >
              <Typography variant="body2" color="text.secondary">
                Suelta aquí una tarea
              </Typography>
            </Box>
          )}
        </Box>
      </SortableContext>
    </Paper>
  );
}
