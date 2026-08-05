// src/routes/guards/ManagerRoute.tsx
import { Outlet } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";

/**
 * Restringe rotas cujos endpoints são protegidos por @RequireManager() no
 * backend. `isManager` vem de UserAppAccess.isManager *deste* app — não da
 * flag global `dev` do Nexus (ver ManagerGuard/Fase 3): é a semântica
 * certa, já que quase nenhum usuário de app-folha é dev.
 *
 * Roda dentro do ProtectedRoute, então a autenticação já está garantida
 * aqui — é só uma barreira de interface, a autorização de verdade continua
 * no backend (403 mesmo se alguém forjar a sessão no localStorage).
 *
 * Sem <Navigate>: neste template a única rota privada é justamente a que
 * exige gestor, então redirecionar entraria em loop. Em apps com mais
 * telas, troque por um redirect para uma rota não-gestor de fato.
 */
export function ManagerRoute() {
  const { isManager } = useAuth();

  if (!isManager) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-2 p-10 text-center text-gray-500">
        <p className="text-lg font-medium text-gray-700">Acesso restrito</p>
        <p className="text-sm">Esta área é exclusiva para gestores.</p>
      </div>
    );
  }

  return <Outlet />;
}
