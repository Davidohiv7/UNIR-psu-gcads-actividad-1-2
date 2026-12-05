"use client";

import Alert, { type AlertColor } from "@mui/material/Alert";
import Snackbar from "@mui/material/Snackbar";
import { createContext, use, useCallback, useMemo, useState, type ReactNode } from "react";

const AUTO_HIDE_MS = 4000;

interface Notification {
  id: number;
  message: string;
  severity: AlertColor;
}

interface NotifyApi {
  success: (message: string) => void;
  error: (message: string) => void;
}

const NotifyContext = createContext<NotifyApi | null>(null);

/** Avisos tipo snackbar (éxito y error) para toda la aplicación. */
export function NotificationProvider({ children }: { children: ReactNode }) {
  const [notification, setNotification] = useState<Notification | null>(null);

  const show = useCallback((message: string, severity: AlertColor) => {
    setNotification({ id: Date.now(), message, severity });
  }, []);

  const api = useMemo<NotifyApi>(
    () => ({
      success: (message) => show(message, "success"),
      error: (message) => show(message, "error"),
    }),
    [show],
  );

  const close = () => setNotification(null);

  return (
    <NotifyContext value={api}>
      {children}
      <Snackbar
        key={notification?.id}
        open={notification !== null}
        autoHideDuration={AUTO_HIDE_MS}
        onClose={(_event, reason) => reason !== "clickaway" && close()}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        {notification ? (
          <Alert severity={notification.severity} variant="filled" onClose={close}>
            {notification.message}
          </Alert>
        ) : undefined}
      </Snackbar>
    </NotifyContext>
  );
}

export function useNotify(): NotifyApi {
  const api = use(NotifyContext);
  if (!api) throw new Error("useNotify debe usarse dentro de NotificationProvider");
  return api;
}
