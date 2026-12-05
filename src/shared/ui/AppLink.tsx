"use client";

import MuiLink, { type LinkProps as MuiLinkProps } from "@mui/material/Link";
import NextLink from "next/link";

type AppLinkProps = Omit<MuiLinkProps, "component" | "href"> & { href: string };

/**
 * Enlace con el estilo de MUI y la navegación de Next.js.
 * Es un Client Component porque `component={NextLink}` pasa una función como prop, y eso no
 * se puede hacer desde un Server Component.
 */
export function AppLink({ href, ...props }: AppLinkProps) {
  return <MuiLink component={NextLink} href={href} {...props} />;
}
