// src/layouts/AppLayout.tsx
import { useState } from "react";
import {
  LeftSidebar,
  ChangePasswordModal,
  type LeftSidebarProps,
} from "@hgf-projects/hgf-design-system";
import { Outlet, useNavigate } from "react-router-dom";
import { ScrollText } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { getErrorMessage } from "@/lib/error-message";
import { changeFirstAccessPassword } from "@/services/auth/auth.service";
import { ROUTES } from "@/routes/routes.config";

function getInitials(name: string): string {
  const [first, second] = name.trim().split(/\s+/);
  return `${first?.[0] ?? ""}${second?.[0] ?? ""}`.toUpperCase();
}

export function AppLayout() {
  const { user, isManager, logout, clearFirstAccess } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | undefined>();

  async function handleChangePassword(password: string) {
    setError(undefined);
    setLoading(true);
    try {
      await changeFirstAccessPassword({ newPassword: password });
      // O token continua válido — só a flag no corpo do login estava
      // obsoleta. Fecha o modal sem precisar de um novo login.
      clearFirstAccess();
    } catch (err) {
      setError(
        getErrorMessage(err, "Não foi possível cadastrar a nova senha."),
      );
    } finally {
      setLoading(false);
    }
  }

  const sidebarProps: LeftSidebarProps = {
    title: "template_code",
    subtitle: "Auditoria",
    activeKey: "logs",
    onItemClick: () => navigate(ROUTES.LOGS),
    user: user && {
      name: user.name,
      role: isManager ? "Gestor" : "Usuário",
      initials: getInitials(user.name),
      onLogout: logout,
    },
    items: [{ key: "logs", label: "Log de auditoria", icon: ScrollText }],
  };

  return (
    <div className="flex h-screen overflow-hidden">
      <LeftSidebar {...sidebarProps} />

      <main className="flex-1 h-full min-w-0 overflow-y-auto bg-[#eff0f3]">
        <Outlet />
      </main>

      {/*
        Nível de layout, não de página — assim nenhuma tela privada escapa
        do bloqueio de primeiro acesso. Enquanto user.firstAccess for true,
        o modal não fecha (bloqueante por design: ele próprio não tem botão
        de fechar quando isOpen).
      */}
      <ChangePasswordModal
        isOpen={Boolean(user?.firstAccess)}
        onSubmit={(password) => void handleChangePassword(password)}
        loading={loading}
        error={error}
        minLength={8}
      />
    </div>
  );
}
