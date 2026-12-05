"use client";

import { BarChart } from "@mui/x-charts/BarChart";
import { formatDateOnly, formatDayMonth } from "@/shared/lib/format";
import { brandColors } from "@/shared/theme/palette";
import type { CompletedPerDay } from "../../domain/stats.types";

const CHART_HEIGHT_PX = 280;

/** Tareas completadas por día en los últimos 14 días (RF-62). */
export function CompletedPerDayChart({ days }: { days: CompletedPerDay[] }) {
  const maxCount = Math.max(0, ...days.map((day) => day.count));

  return (
    <BarChart
      height={CHART_HEIGHT_PX}
      xAxis={[
        {
          scaleType: "band",
          data: days.map((day) => day.date),
          valueFormatter: (date: string, context) =>
            context.location === "tick" ? formatDayMonth(date) : formatDateOnly(date),
          tickLabelStyle: { fontSize: 11 },
        },
      ]}
      yAxis={[
        {
          // Enteros: no tiene sentido "0,5 tareas". Con pocos datos se fija un máximo mínimo.
          tickMinStep: 1,
          max: Math.max(maxCount, 4),
          valueFormatter: (value: number) => String(value),
        },
      ]}
      series={[
        {
          data: days.map((day) => day.count),
          label: "Completadas",
          color: brandColors.primary,
          valueFormatter: (value) => (value === 1 ? "1 tarea" : `${value ?? 0} tareas`),
        },
      ]}
      hideLegend
      margin={{ left: 0, right: 8 }}
      borderRadius={4}
    />
  );
}
