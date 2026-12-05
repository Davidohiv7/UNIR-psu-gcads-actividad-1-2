"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import CardActionArea from "@mui/material/CardActionArea";
import CardContent from "@mui/material/CardContent";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { TaskStatus } from "@/generated/prisma/enums";
import { TagChip } from "@/modules/tags/ui/components/TagChip";
import { isOverdue } from "@/modules/tasks/domain/task.rules";
import type { TaskDto } from "@/modules/tasks/domain/task.types";
import { DueDateLabel, PriorityChip } from "@/modules/tasks/ui/components/TaskBadges";
import type { DateOnly } from "@/shared/lib/date-only";

const MAX_VISIBLE_TAGS = 3;

interface CardContentProps {
  task: TaskDto;
  today: DateOnly;
}

/** Contenido visual de una tarjeta; lo comparten la tarjeta y su "fantasma" al arrastrar. */
export function TaskCardBody({ task, today }: CardContentProps) {
  const overdue = isOverdue(task, today);
  const isDone = task.status === TaskStatus.DONE;
  const hiddenTags = task.tags.length - MAX_VISIBLE_TAGS;

  return (
    <CardContent sx={{ p: 1.5, "&:last-child": { pb: 1.5 } }}>
      <Typography
        variant="body2"
        sx={{
          fontWeight: 600,
          wordBreak: "break-word",
          textDecoration: isDone ? "line-through" : "none",
          color: isDone ? "text.secondary" : "text.primary",
        }}
      >
        {task.title}
      </Typography>
      <Stack direction="row" sx={{ mt: 1, flexWrap: "wrap", gap: 0.75, alignItems: "center" }}>
        <PriorityChip priority={task.priority} />
        <Stack direction="row" spacing={0.5} sx={{ alignItems: "center", minWidth: 0 }}>
          <Box
            sx={{
              width: 8,
              height: 8,
              borderRadius: "50%",
              flexShrink: 0,
              bgcolor: task.project.color,
            }}
          />
          <Typography variant="caption" color="text.secondary" noWrap>
            {task.project.name}
          </Typography>
        </Stack>
      </Stack>
      {task.dueDate && (
        <Box sx={{ mt: 1 }}>
          <DueDateLabel dueDate={task.dueDate} isOverdue={overdue} />
        </Box>
      )}
      {task.tags.length > 0 && (
        <Stack direction="row" sx={{ mt: 1, flexWrap: "wrap", gap: 0.5 }}>
          {task.tags.slice(0, MAX_VISIBLE_TAGS).map((tag) => (
            <TagChip key={tag.id} name={tag.name} color={tag.color} />
          ))}
          {hiddenTags > 0 && (
            <Typography variant="caption" color="text.secondary">
              +{hiddenTags}
            </Typography>
          )}
        </Stack>
      )}
    </CardContent>
  );
}

interface KanbanCardProps extends CardContentProps {
  onOpen: () => void;
}

/** Tarjeta arrastrable. Un clic (sin arrastrar) abre la edición de la tarea. */
export function KanbanCard({ task, today, onOpen }: KanbanCardProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: task.id,
  });
  const overdue = isOverdue(task, today);

  return (
    <Card
      ref={setNodeRef}
      variant="outlined"
      sx={{
        transform: CSS.Transform.toString(transform),
        transition,
        // La tarjeta original queda como hueco mientras se arrastra su copia (DragOverlay).
        opacity: isDragging ? 0.35 : 1,
        borderLeft: 3,
        borderLeftColor: overdue ? "error.main" : "transparent",
        touchAction: "manipulation",
      }}
    >
      <CardActionArea
        {...attributes}
        {...listeners}
        onClick={onOpen}
        aria-roledescription="tarjeta arrastrable"
        aria-label={`${task.title}. Pulsa para editar o arrastra para mover`}
        sx={{ cursor: isDragging ? "grabbing" : "grab" }}
      >
        <TaskCardBody task={task} today={today} />
      </CardActionArea>
    </Card>
  );
}
