"use client";

import DeleteOutlined from "@mui/icons-material/DeleteOutlined";
import EditOutlined from "@mui/icons-material/EditOutlined";
import Box from "@mui/material/Box";
import Checkbox from "@mui/material/Checkbox";
import Chip from "@mui/material/Chip";
import IconButton from "@mui/material/IconButton";
import ListItem from "@mui/material/ListItem";
import Stack from "@mui/material/Stack";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { TaskStatus } from "@/generated/prisma/enums";
import { TagChip } from "@/modules/tags/ui/components/TagChip";
import type { DateOnly } from "@/shared/lib/date-only";
import { TASK_STATUS_LABEL } from "../../domain/task.labels";
import { isOverdue } from "../../domain/task.rules";
import type { TaskDto } from "../../domain/task.types";
import { DueDateLabel, PriorityChip } from "./TaskBadges";

interface TaskListItemProps {
  task: TaskDto;
  today: DateOnly;
  divider: boolean;
  isToggling: boolean;
  onToggleDone: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

export function TaskListItem({
  task,
  today,
  divider,
  isToggling,
  onToggleDone,
  onEdit,
  onDelete,
}: TaskListItemProps) {
  const isDone = task.status === TaskStatus.DONE;
  const overdue = isOverdue(task, today);

  return (
    <ListItem
      divider={divider}
      alignItems="flex-start"
      sx={{
        gap: 1,
        py: 1.5,
        borderLeft: 3,
        borderLeftColor: overdue ? "error.main" : "transparent",
      }}
      secondaryAction={
        <Stack direction="row">
          <Tooltip title="Editar">
            <IconButton onClick={onEdit} aria-label={`Editar ${task.title}`}>
              <EditOutlined fontSize="small" />
            </IconButton>
          </Tooltip>
          <Tooltip title="Eliminar">
            <IconButton onClick={onDelete} aria-label={`Eliminar ${task.title}`}>
              <DeleteOutlined fontSize="small" />
            </IconButton>
          </Tooltip>
        </Stack>
      }
    >
      <Checkbox
        edge="start"
        checked={isDone}
        disabled={isToggling}
        onChange={onToggleDone}
        slotProps={{
          input: { "aria-label": isDone ? "Marcar como pendiente" : "Marcar como hecha" },
        }}
        sx={{ mt: -0.5 }}
      />
      <Box sx={{ minWidth: 0, flexGrow: 1, pr: 10 }}>
        <Typography
          sx={{
            fontWeight: 600,
            textDecoration: isDone ? "line-through" : "none",
            color: isDone ? "text.secondary" : "text.primary",
            wordBreak: "break-word",
          }}
        >
          {task.title}
        </Typography>
        {task.description && (
          <Typography
            variant="body2"
            color="text.secondary"
            sx={{ mt: 0.25, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}
          >
            {task.description}
          </Typography>
        )}
        <Stack direction="row" sx={{ mt: 1, flexWrap: "wrap", gap: 1, alignItems: "center" }}>
          <PriorityChip priority={task.priority} />
          {!isDone && task.status !== TaskStatus.TODO && (
            <Chip size="small" variant="outlined" label={TASK_STATUS_LABEL[task.status]} />
          )}
          <Stack direction="row" spacing={0.5} sx={{ alignItems: "center" }}>
            <Box sx={{ width: 10, height: 10, borderRadius: "50%", bgcolor: task.project.color }} />
            <Typography variant="body2" color="text.secondary">
              {task.project.name}
            </Typography>
          </Stack>
          {task.dueDate && <DueDateLabel dueDate={task.dueDate} isOverdue={overdue} />}
          {task.tags.map((tag) => (
            <TagChip key={tag.id} name={tag.name} color={tag.color} />
          ))}
        </Stack>
      </Box>
    </ListItem>
  );
}
