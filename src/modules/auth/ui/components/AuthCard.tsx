import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import type { ReactNode } from "react";

interface AuthCardProps {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer: ReactNode;
}

/** Tarjeta común de las pantallas de login y registro. */
export function AuthCard({ title, subtitle, children, footer }: AuthCardProps) {
  return (
    <Card variant="outlined" sx={{ width: "100%", maxWidth: 420 }}>
      <CardContent sx={{ p: { xs: 3, sm: 4 } }}>
        <Stack spacing={3}>
          <Stack spacing={0.5}>
            <Typography variant="h5" component="h1">
              {title}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {subtitle}
            </Typography>
          </Stack>
          {children}
          <Typography variant="body2" color="text.secondary" sx={{ textAlign: "center" }}>
            {footer}
          </Typography>
        </Stack>
      </CardContent>
    </Card>
  );
}
