// src/pages/public/login.tsx
import { useState } from "react";
import { useLocation, useNavigate, type Location } from "react-router-dom";
import {
  AlertToast,
  LoginScreen,
  type LoginScreenSubmitData,
} from "@hgf-projects/hgf-design-system";
import { useAuth } from "@/hooks/useAuth";
import { getErrorMessage } from "@/lib/error-message";
import { ROUTES } from "@/routes/routes.config";

interface LocationState {
  from?: Location;
}

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const from =
    (location.state as LocationState | null)?.from?.pathname ?? ROUTES.LOGS;

  async function handleSubmit(data: LoginScreenSubmitData) {
    setError(null);
    setLoading(true);

    try {
      // Sem identifierTypes aqui de propósito: mantém o default do design
      // system (email/CRM/COREN) — a maioria dos apps-folha atende
      // profissionais de saúde. Restrinja explicitamente se o seu app
      // aceitar só e-mail/CPF, por exemplo.
      await login({
        login: data.username,
        password: data.password,
        loginType: data.identifierType,
      });
      navigate(from, { replace: true });
    } catch (err) {
      // O backend já colapsa qualquer recusa do Nexus (senha errada, app
      // inativo, sem acesso...) numa mensagem genérica — ver
      // nexus-error.mapper. Não há oráculo de enumeração para vazar aqui.
      setError(getErrorMessage(err, "Não foi possível entrar."));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="w-full h-full">
      <AlertToast
        isOpen={error !== null}
        onClose={() => setError(null)}
        type="danger"
        position="top-right"
        title="Não foi possível entrar"
        message={error}
        duration={6000}
      />
      <LoginScreen
        appName="template_code"
        usernameLabel="E-mail"
        usernamePlaceholder="seu.email@exemplo.com"
        usernameType="email"
        usernameName="username"
        passwordLabel="Senha"
        submitLabel={loading ? "Entrando..." : "Entrar"}
        onSubmit={(data) => void handleSubmit(data)}
      />
    </div>
  );
}
