"use client";

import Box from "@mui/material/Box";
import LinearProgress from "@mui/material/LinearProgress";
import Link from "@mui/material/Link";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import NextLink from "next/link";
import { serializeTaskFilters } from "@/modules/tasks/domain/task.filters";
import { ROUTES } from "@/shared/lib/routes";
import type { ProjectProgress } from "../../domain/stats.types";

/** Porcentaje de tareas completadas por proyecto (RF-61). */
export function ProjectProgressList({ projects }: { projects: ProjectProgress[] }) {
  return (
    <Stack spacing={2.5}>
      {projects.map((project) => (
        <Box key={project.id}>
          <Stack direction="row" sx={{ justifyContent: "space-between", mb: 0.5, gap: 2 }}>
            <Link
              component={NextLink}
              href={`${ROUTES.tasks}?${serializeTaskFilters({ projectId: project.id })}`}
              underline="hover"
              color="text.primary"
              sx={{ fontWeight: 600, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis" }}
            >
              {project.name}
            </Link>
            <Typography variant="body2" color="text.secondary" sx={{ flexShrink: 0 }}>
              {project.done}/{project.total} · {project.percent}%
            </Typography>
          </Stack>
          <LinearProgress
            variant="determinate"
            value={project.percent}
            aria-label={`Progreso de ${project.name}: ${project.percent}%`}
            sx={{
              height: 10,
              borderRadius: 5,
              bgcolor: "action.hover",
              "& .MuiLinearProgress-bar": { bgcolor: project.color, borderRadius: 5 },
            }}
          />
        </Box>
      ))}
    </Stack>
  );
}
