import { Suspense, type ReactNode } from "react";
import { AppShell } from "@/shared/ui/AppShell";
import { CurrentUserMenu, CurrentUserMenuFallback } from "./_components/CurrentUserMenu";

/**
 * Layout de las páginas con sesión. El proxy ya redirige a /login sin sesión; aquí solo
 * se lee la sesión para el menú de usuario, dentro de Suspense para que el resto del layout
 * forme parte del shell estático.
 */
export default function PrivateLayout({ children }: { children: ReactNode }) {
  return (
    <AppShell
      userMenu={
        <Suspense fallback={<CurrentUserMenuFallback />}>
          <CurrentUserMenu />
        </Suspense>
      }
    >
      {children}
    </AppShell>
  );
}
