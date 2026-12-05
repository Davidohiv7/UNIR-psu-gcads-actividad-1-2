import EventOutlined from "@mui/icons-material/EventOutlined";
import Chip from "@mui/material/Chip";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { formatDateOnly } from "@/shared/lib/format";
import type { DateOnly } from "@/shared/lib/date-only";
import { neutral } from "@/shared/theme/palette";
import { PRIORITY_VALUE } from "../../domain/priority";
import type { PriorityDto } from "../../domain/priority";

/** Prioridad con el color acordado (sección 8 del plan): Baja neutral, Media primary, Alta secondary. */
export function PriorityChip({ priority }: { priority: PriorityDto }) {
  if (priority.value >= PRIORITY_VALUE.HIGH) {
    return <Chip size="small" color="secondary" label={priority.label} />;
  }
  if (priority.value === PRIORITY_VALUE.MEDIUM) {
    return <Chip size="small" color="primary" label={priority.label} />;
  }
  return (
    <Chip size="small" label={priority.label} sx={{ bgcolor: neutral, color: "common.white" }} />
  );
}

interface DueDateLabelProps {
  dueDate: DateOnly;
  isOverdue: boolean;
}

/** Fecha límite; en rojo y con el texto "Vencida" si lo está (RF-25). */
export function DueDateLabel({ dueDate, isOverdue }: DueDateLabelProps) {
  return (
    <Stack
      direction="row"
      spacing={0.5}
      sx={{ alignItems: "center", color: isOverdue ? "error.main" : "text.secondary" }}
    >
      <EventOutlined sx={{ fontSize: 16 }} />
      <Typography variant="body2" color="inherit" sx={{ fontWeight: isOverdue ? 600 : 400 }}>
        {isOverdue ? `Vencida · ${formatDateOnly(dueDate)}` : formatDateOnly(dueDate)}
      </Typography>
    </Stack>
  );
}
