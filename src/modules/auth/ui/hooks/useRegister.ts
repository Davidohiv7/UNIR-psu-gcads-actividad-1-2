"use client";

import { useMutation } from "@tanstack/react-query";
import { apiFetch } from "@/shared/lib/api-client";
import type { PublicUser, RegisterInput } from "../../domain/auth.schemas";

const REGISTER_ENDPOINT = "/api/auth/register";

export function useRegister() {
  return useMutation({
    mutationFn: (input: RegisterInput) =>
      apiFetch<PublicUser>(REGISTER_ENDPOINT, { method: "POST", body: input }),
  });
}
