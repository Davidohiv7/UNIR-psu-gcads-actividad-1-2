import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthCard } from "@/modules/auth/ui/components/AuthCard";
import { LoginForm } from "@/modules/auth/ui/components/LoginForm";
import { ROUTES } from "@/shared/lib/routes";
import { AppLink } from "@/shared/ui/AppLink";

export const metadata: Metadata = { title: "Iniciar sesión · TaskFlow" };

export default function LoginPage() {
  return (
    <AuthCard
      title="Iniciar sesión"
      subtitle="Accede a tus tareas"
      footer={
        <>
          ¿No tienes cuenta? <AppLink href={ROUTES.register}>Regístrate</AppLink>
        </>
      }
    >
      {/* LoginForm lee `callbackUrl` de la URL (dato de la petición): va dentro de Suspense. */}
      <Suspense>
        <LoginForm />
      </Suspense>
    </AuthCard>
  );
}
