"use client";

import CssBaseline from "@mui/material/CssBaseline";
import { ThemeProvider } from "@mui/material/styles";
import { AppRouterCacheProvider } from "@mui/material-nextjs/v16-appRouter";
import { QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { signOut } from "next-auth/react";
import { useState, type ReactNode } from "react";
import { makeQueryClient } from "@/shared/lib/query-client";
import { ROUTES } from "@/shared/lib/routes";
import { theme } from "@/shared/theme/theme";
import { NotificationProvider } from "./NotificationProvider";

interface ProvidersProps {
  children: ReactNode;
}

/** Cierra la sesión (borra la cookie) y vuelve al login cuando la API responde 401. */
function handleUnauthorized() {
  void signOut({ redirectTo: ROUTES.login });
}

/** Providers globales de cliente: caché de estilos de MUI, tema, avisos y TanStack Query. */
export function Providers({ children }: ProvidersProps) {
  // Un QueryClient por sesión de navegador; useState evita recrearlo en cada render.
  const [queryClient] = useState(() => makeQueryClient(handleUnauthorized));

  return (
    <AppRouterCacheProvider>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <QueryClientProvider client={queryClient}>
          <NotificationProvider>{children}</NotificationProvider>
          {process.env.NODE_ENV === "development" && <ReactQueryDevtools initialIsOpen={false} />}
        </QueryClientProvider>
      </ThemeProvider>
    </AppRouterCacheProvider>
  );
}
