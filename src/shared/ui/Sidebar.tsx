"use client";

import Box from "@mui/material/Box";
import List from "@mui/material/List";
import ListItemButton from "@mui/material/ListItemButton";
import ListItemIcon from "@mui/material/ListItemIcon";
import ListItemText from "@mui/material/ListItemText";
import Toolbar from "@mui/material/Toolbar";
import Typography from "@mui/material/Typography";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ROUTES } from "@/shared/lib/routes";
import { findNavItem, NAV_ITEMS } from "./navigation";

interface SidebarProps {
  /** Se llama al navegar, para cerrar el cajón en móvil. */
  onNavigate?: () => void;
}

/** Menú lateral de navegación con la sección activa resaltada. */
export function Sidebar({ onNavigate }: SidebarProps) {
  const pathname = usePathname();
  const activeHref = findNavItem(pathname)?.href;

  return (
    <Box>
      <Toolbar>
        <Typography
          variant="h6"
          component={Link}
          href={ROUTES.dashboard}
          onClick={onNavigate}
          sx={{ color: "primary.main", textDecoration: "none" }}
        >
          TaskFlow
        </Typography>
      </Toolbar>
      <List component="nav" aria-label="Secciones" sx={{ px: 1 }}>
        {NAV_ITEMS.map(({ label, href, icon: Icon }) => {
          const isActive = href === activeHref;
          return (
            <ListItemButton
              key={href}
              component={Link}
              href={href}
              onClick={onNavigate}
              selected={isActive}
              aria-current={isActive ? "page" : undefined}
              sx={{
                borderRadius: 1,
                mb: 0.5,
                // Indicador de sección activa con el color de marca (acento sin texto encima).
                borderLeft: 3,
                borderColor: isActive ? "primary.light" : "transparent",
              }}
            >
              <ListItemIcon sx={{ color: isActive ? "primary.main" : "text.secondary" }}>
                <Icon />
              </ListItemIcon>
              <ListItemText primary={label} />
            </ListItemButton>
          );
        })}
      </List>
    </Box>
  );
}
