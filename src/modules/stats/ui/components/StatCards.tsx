"use client";

import AutorenewOutlined from "@mui/icons-material/AutorenewOutlined";
import ChecklistOutlined from "@mui/icons-material/ChecklistOutlined";
import EventOutlined from "@mui/icons-material/EventOutlined";
import TaskAltOutlined from "@mui/icons-material/TaskAltOutlined";
import WarningAmberOutlined from "@mui/icons-material/WarningAmberOutlined";
import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import CardActionArea from "@mui/material/CardActionArea";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import NextLink from "next/link";
import type { ReactNode } from "react";
import { TaskStatus } from "@/generated/prisma/enums";
import { serializeTaskFilters } from "@/modules/tasks/domain/task.filters";
import { SortOrder, TaskSort, type TaskFilters } from "@/modules/tasks/domain/task.schemas";
import { ROUTES } from "@/shared/lib/routes";
import type { StatsTotals } from "../../domain/stats.types";

interface StatDefinition {
  key: keyof StatsTotals;
  label: string;
  icon: ReactNode;
  /** Filtros de la lista de tareas a la que lleva el indicador. */
  filters: Partial<TaskFilters>;
  /** Color del valor cuando es mayor que 0 (alertas). */
  alertColor?: string;
}

const STATS: readonly StatDefinition[] = [
  { key: "total", label: "Tareas", icon: <ChecklistOutlined />, filters: {} },
  {
    key: "done",
    label: "Completadas",
    icon: <TaskAltOutlined />,
    filters: { status: TaskStatus.DONE },
  },
  {
    key: "inProgress",
    label: "En progreso",
    icon: <AutorenewOutlined />,
    filters: { status: TaskStatus.IN_PROGRESS },
  },
  {
    key: "overdue",
    label: "Vencidas",
    icon: <WarningAmberOutlined />,
    filters: { overdue: true },
    alertColor: "error.main",
  },
  {
    key: "dueSoon",
    label: "Vencen en 7 días",
    icon: <EventOutlined />,
    // No hay filtro "próximas": se lleva a la lista ordenada por fecha límite.
    filters: { sort: TaskSort.DUE_DATE, order: SortOrder.ASC },
    alertColor: "secondary.main",
  },
];

function tasksHref(filters: Partial<TaskFilters>): string {
  const query = serializeTaskFilters(filters).toString();
  return query ? `${ROUTES.tasks}?${query}` : ROUTES.tasks;
}

/** Cinco indicadores del dashboard (RF-60); cada uno enlaza a la lista filtrada. */
export function StatCards({ totals }: { totals: StatsTotals }) {
  return (
    <Box
      sx={{
        display: "grid",
        gap: 2,
        gridTemplateColumns: { xs: "repeat(2, 1fr)", sm: "repeat(3, 1fr)", lg: "repeat(5, 1fr)" },
      }}
    >
      {STATS.map((stat) => {
        const value = totals[stat.key];
        const isAlert = Boolean(stat.alertColor) && value > 0;
        return (
          <Card key={stat.key} variant="outlined">
            <CardActionArea
              component={NextLink}
              href={tasksHref(stat.filters)}
              sx={{ p: 2, height: "100%" }}
            >
              <Stack
                direction="row"
                spacing={1}
                sx={{ alignItems: "center", color: "text.secondary" }}
              >
                <Box sx={{ display: "flex", color: isAlert ? stat.alertColor : "primary.light" }}>
                  {stat.icon}
                </Box>
                <Typography variant="body2">{stat.label}</Typography>
              </Stack>
              <Typography
                variant="h4"
                component="p"
                sx={{ mt: 1, color: isAlert ? stat.alertColor : "text.primary" }}
              >
                {value}
              </Typography>
            </CardActionArea>
          </Card>
        );
      })}
    </Box>
  );
}
