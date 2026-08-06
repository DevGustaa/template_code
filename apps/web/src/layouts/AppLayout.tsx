// src/layouts/AppLayout.tsx
import { useState } from "react";
import {
  LeftSidebar,
  ChangePasswordModal,
  HorizontalIcon,
  type LeftSidebarProps,
} from "@hgf-projects/hgf-design-system";
import { Outlet, useNavigate } from "react-router-dom";
import { Menu, ScrollText, X } from "lucide-react";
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
  // Igual ao Nexus: em telas menores a sidebar vira off-canvas (some por
  // padrão) e sobrepõe o conteúdo quando aberta, em vez de dividir o
  // espaço com o main.
  const [sidebarOpen, setSidebarOpen] = useState(false);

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
    onItemClick: () => {
      navigate(ROUTES.LOGS);
      setSidebarOpen(false);
    },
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
      {/*
        Overlay: só existe (e só bloqueia clique) em telas < lg, quando a
        sidebar está aberta. Clicar nele fecha a sidebar, igual no Nexus.
      */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      <div
        className={`fixed inset-y-0 left-0 z-40 h-full transform transition-transform duration-200 ease-in-out lg:static lg:z-auto lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <LeftSidebar {...sidebarProps} />
      </div>

      <main className="flex-1 h-full min-w-0 overflow-y-auto bg-[#eff0f3]">
        <button
          type="button"
          onClick={() => setSidebarOpen((open) => !open)}
          className="m-3 inline-flex items-center justify-center rounded-md p-2 text-gray-700 hover:bg-gray-200 lg:hidden"
          aria-label={sidebarOpen ? "Fechar menu" : "Abrir menu"}
        >
          {sidebarOpen ? <X size={22} /> : <Menu size={22} />}
        </button>

        {/* Só em tablet: abaixo disso o hambúrguer já cumpre o papel de
            marca no topo; acima disso a sidebar expandida já mostra o
            logo. Fixo no canto para não competir com o header de cada
            página. O wrapper carrega o hidden/breakpoints — className no
            HorizontalIcon sobrescreveria a classe de tamanho interna. */}
        <div className="fixed right-4 top-3 z-20 hidden md:block lg:hidden">
          <HorizontalIcon type="default" size="small" />
        </div>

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
