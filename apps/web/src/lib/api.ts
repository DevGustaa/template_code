// src/lib/api.ts
import axios from "axios";
import { clearStoredSession, readStoredSession } from "./auth-storage";

// Sem header x-service-key aqui — diferente do Nexus, quem guarda a chave
// do Nexus é o BFF (apps/api). O browser nunca vê essa chave.
export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? "http://localhost:3001",
});

api.interceptors.request.use((config) => {
  const session = readStoredSession();
  if (session?.token) {
    config.headers.Authorization = `Bearer ${session.token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (!axios.isAxiosError(error)) {
      return Promise.reject(error);
    }

    // POST /auth/login agora responde 401 para credencial inválida (ver
    // nexus-error.mapper no backend) — sem esta guarda, o interceptor
    // redirecionaria para /login a cada tentativa de senha errada e a
    // mensagem de erro do formulário nunca apareceria na tela.
    const isLoginRequest = error.config?.url === "/auth/login";

    if (error.response?.status === 401 && !isLoginRequest) {
      clearStoredSession();
      if (window.location.pathname !== "/login") {
        window.location.assign("/login");
      }
    }

    return Promise.reject(error);
  },
);
