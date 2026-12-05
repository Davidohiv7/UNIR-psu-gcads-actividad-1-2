"use client";

import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Paper from "@mui/material/Paper";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import NextLink from "next/link";
import type { ReactNode } from "react";
import { ROUTES } from "@/shared/lib/routes";
import { PageHeader } from "@/shared/ui/PageHeader";
import { ErrorState } from "@/shared/ui/StateViews";
import { COMPLETED_WINDOW_DAYS } from "../../domain/stats.types";
import { useStats } from "../hooks/useStats";
import { CompletedPerDayChart } from "./CompletedPerDayChart";
import { ProjectProgressList } from "./ProjectProgressList";
import { StatCards } from "./StatCards";

function Panel({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  return (
    <Paper variant="outlined" sx={{ p: { xs: 2, sm: 3 }, height: "100%" }}>
      <Typography variant="h6" component="h2">
        {title}
      </Typography>
      {subtitle && (
        <Typography variant="body2" color="text.secondary">
          {subtitle}
        </Typography>
      )}
      <Box sx={{ mt: 2 }}>{children}</Box>
    </Paper>
  );
}

/** Pantalla /dashboard (RF-60 a RF-62). */
export function DashboardView() {
  const statsQuery = useStats();
  const stats = statsQuery.data;

  return (
    <>
      <PageHeader title="Dashboard" description="Resumen de tu progreso" />

      {statsQuery.isError && <ErrorState onRetry={() => statsQuery.refetch()} />}
      {statsQuery.isPending && (
        <Stack spacing={2}>
          <Skeleton variant="rounded" height={104} />
          <Skeleton variant="rounded" height={340} />
        </Stack>
      )}

      {stats && (
        <Stack spacing={3}>
          {stats.projects.length === 0 && (
            <Alert
              severity="info"
              action={
                <Button component={NextLink} href={ROUTES.projects} color="inherit" size="small">
                  Crear proyecto
                </Button>
              }
            >
              Aún no tienes proyectos. Crea uno para empezar a añadir tareas.
            </Alert>
          )}

          <StatCards totals={stats.totals} />

          <Box
            sx={{
              display: "grid",
              gap: 3,
              gridTemplateColumns: { xs: "1fr", lg: "2fr 1fr" },
            }}
          >
            <Panel title="Tareas completadas" subtitle={`Últimos ${COMPLETED_WINDOW_DAYS} días`}>
              <CompletedPerDayChart days={stats.completedPerDay} />
            </Panel>
            <Panel title="Progreso por proyecto">
              {stats.projects.length > 0 ? (
                <ProjectProgressList projects={stats.projects} />
              ) : (
                <Typography color="text.secondary">Sin proyectos todavía.</Typography>
              )}
            </Panel>
          </Box>
        </Stack>
      )}
    </>
  );
}
