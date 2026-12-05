"use client";

import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCorners,
  useSensor,
  useSensors,
  type Announcements,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import { useState } from "react";
import { TASK_STATUS_LABEL, TASK_STATUS_ORDER } from "@/modules/tasks/domain/task.labels";
import type { TaskDto } from "@/modules/tasks/domain/task.types";
import { localDateOnly } from "@/shared/lib/date-only";
import { useNotify } from "@/shared/ui/NotificationProvider";
import { findColumn, moveCard, neighboursOf, type BoardColumns } from "../../domain/board";
import { useMoveTask } from "../hooks/useBoard";
import { TaskCardBody } from "./KanbanCard";
import { KanbanColumn } from "./KanbanColumn";

/** Distancia mínima (px) antes de empezar a arrastrar: por debajo, el gesto es un clic. */
const DRAG_ACTIVATION_DISTANCE_PX = 6;
const MOVE_ERROR_MESSAGE = "No se pudo mover la tarea. Se ha devuelto a su sitio.";

interface KanbanBoardProps {
  /** Columnas tal como las devuelve el servidor. */
  columns: BoardColumns<TaskDto>;
  onOpenTask: (task: TaskDto) => void;
}

/**
 * Tablero con arrastrar y soltar (RF-50 a RF-53).
 * Mientras se arrastra, y hasta que el servidor confirma el movimiento, se muestran unas
 * columnas locales (actualización optimista). Si la API falla, se descartan y la tarjeta
 * vuelve a la posición que tiene en el servidor.
 */
export function KanbanBoard({ columns: serverColumns, onOpenTask }: KanbanBoardProps) {
  const notify = useNotify();
  const moveTask = useMoveTask();
  const [localColumns, setLocalColumns] = useState<BoardColumns<TaskDto> | null>(null);
  const [activeTask, setActiveTask] = useState<TaskDto | null>(null);
  const columns = localColumns ?? serverColumns;
  const today = localDateOnly();

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: DRAG_ACTIVATION_DISTANCE_PX } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  function handleDragStart({ active }: DragStartEvent) {
    const status = findColumn(columns, String(active.id));
    setActiveTask(status ? (columns[status].find((task) => task.id === active.id) ?? null) : null);
    setLocalColumns(columns);
  }

  /** Al pasar a otra columna, la tarjeta se mueve ya en el estado local para abrir hueco. */
  function handleDragOver({ active, over }: DragOverEvent) {
    if (!over) return;
    setLocalColumns((current) => {
      const board = current ?? columns;
      const fromStatus = findColumn(board, String(active.id));
      const toStatus = findColumn(board, String(over.id));
      if (!fromStatus || !toStatus || fromStatus === toStatus) return board;
      const overIndex = board[toStatus].findIndex((task) => task.id === over.id);
      return moveCard(
        board,
        String(active.id),
        toStatus,
        overIndex === -1 ? board[toStatus].length : overIndex,
      );
    });
  }

  async function handleDragEnd({ active, over }: DragEndEvent) {
    setActiveTask(null);
    const taskId = String(active.id);
    const board = localColumns ?? columns;
    const status = findColumn(board, taskId);
    if (!over || !status) {
      setLocalColumns(null);
      return;
    }

    // Reordenación dentro de la columna final.
    let finalBoard = board;
    const overIndex = board[status].findIndex((task) => task.id === over.id);
    if (overIndex !== -1 && over.id !== active.id) {
      finalBoard = moveCard(board, taskId, status, overIndex);
    }

    const neighbours = neighboursOf(finalBoard[status], taskId);
    const original = findColumn(serverColumns, taskId);
    const unchanged =
      original === status &&
      JSON.stringify(neighboursOf(serverColumns[status], taskId)) === JSON.stringify(neighbours);
    if (unchanged) {
      setLocalColumns(null);
      return;
    }

    setLocalColumns(finalBoard);
    try {
      await moveTask.mutateAsync({ id: taskId, status, ...neighbours });
    } catch {
      notify.error(MOVE_ERROR_MESSAGE);
    } finally {
      // Tras confirmar (o fallar) se vuelve a los datos del servidor, ya refrescados.
      setLocalColumns(null);
    }
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
      onDragCancel={() => {
        setActiveTask(null);
        setLocalColumns(null);
      }}
      accessibility={{ announcements: spanishAnnouncements(columns), screenReaderInstructions }}
    >
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "repeat(3, minmax(260px, 1fr))", md: "repeat(3, 1fr)" },
          gap: 2,
          overflowX: "auto",
          pb: 1,
          alignItems: "start",
        }}
      >
        {TASK_STATUS_ORDER.map((status) => (
          <KanbanColumn
            key={status}
            status={status}
            tasks={columns[status]}
            today={today}
            onOpenTask={onOpenTask}
          />
        ))}
      </Box>
      <DragOverlay>
        {activeTask && (
          <Card variant="outlined" sx={{ boxShadow: 6, cursor: "grabbing", rotate: "2deg" }}>
            <TaskCardBody task={activeTask} today={today} />
          </Card>
        )}
      </DragOverlay>
    </DndContext>
  );
}

const screenReaderInstructions = {
  draggable:
    "Para mover una tarea, pulsa espacio o intro, usa las flechas para cambiarla de posición o de columna y vuelve a pulsar espacio o intro para soltarla. Escape cancela.",
};

/** Mensajes para lectores de pantalla en español. */
function spanishAnnouncements(columns: BoardColumns<TaskDto>): Announcements {
  const titleOf = (id: string | number) => {
    const status = findColumn(columns, String(id));
    return status
      ? (columns[status].find((task) => task.id === id)?.title ?? "la tarea")
      : "la tarea";
  };
  const columnOf = (id: string | number) => {
    const status = findColumn(columns, String(id));
    return status ? TASK_STATUS_LABEL[status] : "";
  };
  return {
    onDragStart: ({ active }) => `Has cogido ${titleOf(active.id)}.`,
    onDragOver: ({ active, over }) =>
      over ? `${titleOf(active.id)} está sobre la columna ${columnOf(over.id)}.` : undefined,
    onDragEnd: ({ active, over }) =>
      over
        ? `${titleOf(active.id)} se ha soltado en ${columnOf(over.id)}.`
        : `Movimiento cancelado.`,
    onDragCancel: ({ active }) => `Movimiento de ${titleOf(active.id)} cancelado.`,
  };
}
