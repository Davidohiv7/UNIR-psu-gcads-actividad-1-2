"use client";

import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import { useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { fromZodError, type FormFieldErrors } from "@/shared/lib/form-errors";
import { CALLBACK_URL_PARAM, safeCallbackUrl } from "@/shared/lib/routes";
import { loginSchema } from "../../domain/auth.schemas";
import { useCredentialsSignIn } from "../hooks/useCredentialsSignIn";

const INVALID_CREDENTIALS_MESSAGE = "Email o contraseña incorrectos";
const UNEXPECTED_ERROR_MESSAGE = "No se pudo iniciar sesión. Inténtalo de nuevo.";

export function LoginForm() {
  const searchParams = useSearchParams();
  const signInWithCredentials = useCredentialsSignIn();
  const [values, setValues] = useState({ email: "", password: "" });
  const [fieldErrors, setFieldErrors] = useState<FormFieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    const parsed = loginSchema.safeParse(values);
    if (!parsed.success) {
      setFieldErrors(fromZodError(parsed.error));
      return;
    }
    setFieldErrors({});
    setIsSubmitting(true);
    try {
      const destination = safeCallbackUrl(searchParams.get(CALLBACK_URL_PARAM));
      const succeeded = await signInWithCredentials(parsed.data, destination);
      if (!succeeded) setFormError(INVALID_CREDENTIALS_MESSAGE);
    } catch {
      setFormError(UNEXPECTED_ERROR_MESSAGE);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Stack component="form" noValidate spacing={2} onSubmit={handleSubmit}>
      {formError && <Alert severity="error">{formError}</Alert>}
      <TextField
        label="Email"
        type="email"
        autoComplete="email"
        autoFocus
        value={values.email}
        onChange={(event) => setValues({ ...values, email: event.target.value })}
        error={Boolean(fieldErrors.email)}
        helperText={fieldErrors.email}
      />
      <TextField
        label="Contraseña"
        type="password"
        autoComplete="current-password"
        value={values.password}
        onChange={(event) => setValues({ ...values, password: event.target.value })}
        error={Boolean(fieldErrors.password)}
        helperText={fieldErrors.password}
      />
      <Button type="submit" variant="contained" size="large" loading={isSubmitting}>
        Iniciar sesión
      </Button>
    </Stack>
  );
}
