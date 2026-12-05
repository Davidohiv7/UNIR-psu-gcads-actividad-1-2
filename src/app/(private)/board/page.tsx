import Skeleton from "@mui/material/Skeleton";
import type { Metadata } from "next";
import { Suspense } from "react";
import { BoardView } from "@/modules/board/ui/components/BoardView";

export const metadata: Metadata = { title: "Tablero · TaskFlow" };

export default function BoardPage() {
  return (
    // El proyecto elegido se lee de la URL (useSearchParams): va dentro de Suspense.
    <Suspense fallback={<Skeleton variant="rounded" height={320} />}>
      <BoardView />
    </Suspense>
  );
}
