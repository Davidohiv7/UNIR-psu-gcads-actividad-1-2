// Endpoints de Auth.js: login con credenciales, logout, sesión y CSRF.
import { handlers } from "@/modules/auth/server/auth";

export const { GET, POST } = handlers;
