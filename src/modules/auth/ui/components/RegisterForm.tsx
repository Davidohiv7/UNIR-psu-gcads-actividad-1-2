"use client";

import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import { useState, type FormEvent } from "react";
import { ApiError } from "@/shared/lib/api-client";
import { ErrorCode } from "@/shared/lib/api-types";
import { fromApiDetails, fromZodError, type FormFieldErrors } from "@/shared/lib/form-errors";
import { DEFAULT_AUTHENTICATED_ROUTE } from "@/shared/lib/routes";
import {
  PASSWORD_MIN_LENGTH,
  registerFormSchema,
  type RegisterFormInput,
} from "../../domain/auth.schemas";
import { useCredentialsSignIn } from "../hooks/useCredentialsSignIn";
import { useRegister } from "../hooks/useRegister";

const UNEXPECTED_ERROR_MESSAGE = "No se pudo crear la cuenta. Inténtalo de nuevo.";

const EMPTY_FORM: RegisterFormInput = { name: "", email: "", password: "", confirmPassword: "" };

export function RegisterForm() {
  const registerMutation = useRegister();
  const signInWithCredentials = useCredentialsSignIn();
  const [values, setValues] = useState<RegisterFormInput>(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState<FormFieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSigningIn, setIsSigningIn] = useState(false);

  const setField = (field: keyof RegisterFormInput) => (value: string) =>
    setValues((current) => ({ ...current, [field]: value }));

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    const parsed = registerFormSchema.safeParse(values);
    if (!parsed.success) {
      setFieldErrors(fromZodError(parsed.error));
      return;
    }
    setFieldErrors({});
    const { confirmPassword: _confirmPassword, ...input } = parsed.data;

    try {
      await registerMutation.mutateAsync(input);
    } catch (error) {
      if (error instanceof ApiError && error.code === ErrorCode.EMAIL_TAKEN) {
        setFieldErrors({ email: error.message });
      } else if (error instanceof ApiError && error.code === ErrorCode.VALIDATION_ERROR) {
        setFieldErrors(fromApiDetails(error.details));
      } else {
        setFormError(UNEXPECTED_ERROR_MESSAGE);
      }
      return;
    }

    // Cuenta creada: se inicia sesión directamente (RF-01 → RF-02).
    setIsSigningIn(true);
    const signedIn = await signInWithCredentials(
      { email: input.email, password: input.password },
      DEFAULT_AUTHENTICATED_ROUTE,
    ).catch(() => false);
    if (!signedIn) {
      setIsSigningIn(false);
      setFormError("Cuenta creada, pero no se pudo iniciar sesión. Inicia sesión manualmente.");
    }
  }

  const isSubmitting = registerMutation.isPending || isSigningIn;

  return (
    <Stack component="form" noValidate spacing={2} onSubmit={handleSubmit}>
      {formError && <Alert severity="error">{formError}</Alert>}
      <TextField
        label="Nombre"
        autoComplete="name"
        autoFocus
        value={values.name}
        onChange={(event) => setField("name")(event.target.value)}
        error={Boolean(fieldErrors.name)}
        helperText={fieldErrors.name}
      />
      <TextField
        label="Email"
        type="email"
        autoComplete="email"
        value={values.email}
        onChange={(event) => setField("email")(event.target.value)}
        error={Boolean(fieldErrors.email)}
        helperText={fieldErrors.email}
      />
      <TextField
        label="Contraseña"
        type="password"
        autoComplete="new-password"
        value={values.password}
        onChange={(event) => setField("password")(event.target.value)}
        error={Boolean(fieldErrors.password)}
        helperText={fieldErrors.password ?? `Mínimo ${PASSWORD_MIN_LENGTH} caracteres`}
      />
      <TextField
        label="Confirmar contraseña"
        type="password"
        autoComplete="new-password"
        value={values.confirmPassword}
        onChange={(event) => setField("confirmPassword")(event.target.value)}
        error={Boolean(fieldErrors.confirmPassword)}
        helperText={fieldErrors.confirmPassword}
      />
      <Button type="submit" variant="contained" size="large" loading={isSubmitting}>
        Crear cuenta
      </Button>
    </Stack>
  );
}
