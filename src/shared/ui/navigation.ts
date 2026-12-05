import ChecklistOutlined from "@mui/icons-material/ChecklistOutlined";
import DashboardOutlined from "@mui/icons-material/DashboardOutlined";
import FolderOutlined from "@mui/icons-material/FolderOutlined";
import LocalOfferOutlined from "@mui/icons-material/LocalOfferOutlined";
import ViewKanbanOutlined from "@mui/icons-material/ViewKanbanOutlined";
import type SvgIcon from "@mui/material/SvgIcon";
import { ROUTES, type AppRoute } from "@/shared/lib/routes";

export interface NavItem {
  label: string;
  href: AppRoute;
  icon: typeof SvgIcon;
}

/** Secciones de la aplicación, en el orden del menú lateral. */
export const NAV_ITEMS: readonly NavItem[] = [
  { label: "Dashboard", href: ROUTES.dashboard, icon: DashboardOutlined },
  { label: "Tareas", href: ROUTES.tasks, icon: ChecklistOutlined },
  { label: "Tablero", href: ROUTES.board, icon: ViewKanbanOutlined },
  { label: "Proyectos", href: ROUTES.projects, icon: FolderOutlined },
  { label: "Etiquetas", href: ROUTES.tags, icon: LocalOfferOutlined },
];

export function findNavItem(pathname: string): NavItem | undefined {
  return NAV_ITEMS.find((item) => pathname === item.href || pathname.startsWith(`${item.href}/`));
}
