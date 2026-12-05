import type { Metadata } from "next";
import "@fontsource-variable/roboto-slab";
import "@fontsource-variable/open-sans";
import { Providers } from "@/shared/ui/Providers";

export const metadata: Metadata = {
  title: "TaskFlow",
  description: "Gestor de tareas personales",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // suppressHydrationWarning solo afecta a los atributos de <html> (un nivel): evita falsos
    // positivos de extensiones del navegador (p. ej. LanguageTool) y del script de esquema de color de MUI.
    <html lang="es" suppressHydrationWarning>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
