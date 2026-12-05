"use client";

import MenuIcon from "@mui/icons-material/Menu";
import AppBar from "@mui/material/AppBar";
import Box from "@mui/material/Box";
import Drawer from "@mui/material/Drawer";
import IconButton from "@mui/material/IconButton";
import Toolbar from "@mui/material/Toolbar";
import Typography from "@mui/material/Typography";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { findNavItem } from "./navigation";
import { Sidebar } from "./Sidebar";

const DRAWER_WIDTH_PX = 240;

interface AppShellProps {
  children: ReactNode;
  /** Menú de usuario; se pasa como slot porque lo resuelve el servidor (lee la sesión). */
  userMenu: ReactNode;
}

/**
 * Estructura de las páginas privadas: barra superior, menú lateral y contenido.
 * En escritorio el menú es fijo; en móvil es un cajón temporal (dos Drawers mostrados
 * por CSS según el breakpoint, sin media queries en JS para evitar desajustes de hidratación).
 */
export function AppShell({ children, userMenu }: AppShellProps) {
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const sectionTitle = findNavItem(usePathname())?.label ?? "";
  const closeMobile = () => setIsMobileOpen(false);

  return (
    <Box sx={{ display: "flex", minHeight: "100vh" }}>
      <AppBar
        position="fixed"
        color="inherit"
        elevation={0}
        sx={{
          width: { md: `calc(100% - ${DRAWER_WIDTH_PX}px)` },
          ml: { md: `${DRAWER_WIDTH_PX}px` },
          borderBottom: 1,
          borderColor: "divider",
        }}
      >
        <Toolbar>
          <IconButton
            edge="start"
            onClick={() => setIsMobileOpen(true)}
            aria-label="Abrir menú de navegación"
            sx={{ mr: 1, display: { md: "none" } }}
          >
            <MenuIcon />
          </IconButton>
          {/* En escritorio el título ya lo muestra el PageHeader; en móvil se ve en la barra. */}
          <Typography
            variant="h6"
            component="div"
            sx={{ flexGrow: 1, visibility: { xs: "visible", md: "hidden" } }}
          >
            {sectionTitle}
          </Typography>
          {userMenu}
        </Toolbar>
      </AppBar>

      <Box component="nav" sx={{ width: { md: DRAWER_WIDTH_PX }, flexShrink: { md: 0 } }}>
        <Drawer
          variant="temporary"
          open={isMobileOpen}
          onClose={closeMobile}
          ModalProps={{ keepMounted: true }}
          sx={{
            display: { xs: "block", md: "none" },
            "& .MuiDrawer-paper": { width: DRAWER_WIDTH_PX },
          }}
        >
          <Sidebar onNavigate={closeMobile} />
        </Drawer>
        <Drawer
          variant="permanent"
          open
          sx={{
            display: { xs: "none", md: "block" },
            "& .MuiDrawer-paper": { width: DRAWER_WIDTH_PX, boxSizing: "border-box" },
          }}
        >
          <Sidebar />
        </Drawer>
      </Box>

      <Box component="main" sx={{ flexGrow: 1, minWidth: 0, p: { xs: 2, sm: 3 } }}>
        <Toolbar />
        {children}
      </Box>
    </Box>
  );
}
