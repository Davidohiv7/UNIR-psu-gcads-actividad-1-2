import Skeleton from "@mui/material/Skeleton";
import { auth } from "@/modules/auth/server/auth";
import { UserMenu } from "@/modules/auth/ui/components/UserMenu";

const AVATAR_SIZE_PX = 36;

/**
 * Lee la sesión (dato de la petición) y pinta el menú de usuario.
 * Con Cache Components debe renderizarse dentro de <Suspense> para no bloquear el layout.
 */
export async function CurrentUserMenu() {
  const session = await auth();
  if (!session?.user) return null;
  return <UserMenu name={session.user.name ?? ""} email={session.user.email ?? ""} />;
}

export function CurrentUserMenuFallback() {
  return <Skeleton variant="circular" width={AVATAR_SIZE_PX} height={AVATAR_SIZE_PX} />;
}
