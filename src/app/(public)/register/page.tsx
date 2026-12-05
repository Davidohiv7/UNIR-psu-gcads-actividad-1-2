import type { Metadata } from "next";
import { AuthCard } from "@/modules/auth/ui/components/AuthCard";
import { RegisterForm } from "@/modules/auth/ui/components/RegisterForm";
import { ROUTES } from "@/shared/lib/routes";
import { AppLink } from "@/shared/ui/AppLink";

export const metadata: Metadata = { title: "Crear cuenta · TaskFlow" };

export default function RegisterPage() {
  return (
    <AuthCard
      title="Crear cuenta"
      subtitle="Empieza a organizar tus tareas"
      footer={
        <>
          ¿Ya tienes cuenta? <AppLink href={ROUTES.login}>Inicia sesión</AppLink>
        </>
      }
    >
      <RegisterForm />
    </AuthCard>
  );
}
