import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import type { ReactNode } from "react";

/** Layout de las páginas sin sesión: marca y tarjeta centradas. */
export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <Box
      component="main"
      sx={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 3,
        p: 2,
      }}
    >
      <Typography variant="h4" component="p" sx={{ color: "primary.main" }}>
        TaskFlow
      </Typography>
      {children}
    </Box>
  );
}
