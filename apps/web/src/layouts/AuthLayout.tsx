// src/layouts/AuthLayout.tsx
import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { ROUTES } from "@/routes/routes.config";

export function AuthLayout() {
  const { isAuthenticated, isLoading } = useAuth();

  // Falta no Nexus: sem isto, quem já está logado consegue voltar para
  // /login e ver o formulário de novo em vez de ser levado para a área
  // privada.
  if (!isLoading && isAuthenticated) {
    return <Navigate to={ROUTES.LOGS} replace />;
  }

  return (
    <div className="flex min-h-screen items-center justify-center">
      <Outlet />
    </div>
  );
}
