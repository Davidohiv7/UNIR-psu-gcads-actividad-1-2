import { brandColors } from "@/shared/theme/palette";

/** Proyecto que se crea al registrarse (RF-13). */
export const DEFAULT_PROJECT = {
  name: "Personal",
  description: "Tu primer proyecto",
  color: brandColors.primary,
} as const;
