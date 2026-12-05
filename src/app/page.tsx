import { redirect } from "next/navigation";
import { DEFAULT_AUTHENTICATED_ROUTE } from "@/shared/lib/routes";

/** "/" lleva al dashboard; sin sesión, el proxy redirige antes a /login. */
export default function HomePage() {
  redirect(DEFAULT_AUTHENTICATED_ROUTE);
}
