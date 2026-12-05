"use client";

import CreateNewFolderOutlined from "@mui/icons-material/CreateNewFolderOutlined";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { useState } from "react";
import { ProjectFormDialog } from "./ProjectFormDialog";

const STEPS = [
  { title: "Crea un proyecto", text: "Agrupa tus tareas por ámbito: personal, trabajo, estudios…" },
  { title: "Añade tareas", text: "Con prioridad, fecha límite y etiquetas." },
  { title: "Muévelas en el tablero", text: "Arrástralas entre Por hacer, En progreso y Hecha." },
] as const;

/**
 * Pantalla de bienvenida cuando el usuario no tiene proyectos (decisión 2): explica cómo
 * empezar y permite crear el primero sin salir de la página.
 */
export function NoProjectsScreen() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  return (
    <Paper variant="outlined" sx={{ p: { xs: 3, sm: 5 }, textAlign: "center" }}>
      <Box sx={{ color: "primary.light", "& svg": { fontSize: 56 } }}>
        <CreateNewFolderOutlined />
      </Box>
      <Typography variant="h5" component="h2" sx={{ mt: 1 }}>
        Aún no tienes proyectos
      </Typography>
      <Typography color="text.secondary" sx={{ mt: 1, maxWidth: 480, mx: "auto" }}>
        En TaskFlow cada tarea pertenece a un proyecto. Crea el primero para empezar a organizar tu
        trabajo.
      </Typography>

      <Stack
        component="ol"
        direction={{ xs: "column", md: "row" }}
        spacing={2}
        sx={{ listStyle: "none", p: 0, my: 4, textAlign: "left" }}
      >
        {STEPS.map((step, index) => (
          <Box
            component="li"
            key={step.title}
            sx={{ flex: 1, p: 2, borderRadius: 2, bgcolor: "background.default" }}
          >
            <Typography variant="overline" color="primary.main">
              Paso {index + 1}
            </Typography>
            <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
              {step.title}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {step.text}
            </Typography>
          </Box>
        ))}
      </Stack>

      <Button variant="contained" size="large" onClick={() => setIsDialogOpen(true)}>
        Crear mi primer proyecto
      </Button>
      <ProjectFormDialog open={isDialogOpen} onClose={() => setIsDialogOpen(false)} />
    </Paper>
  );
}
