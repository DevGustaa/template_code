// src/contexts/AuthContext.tsx
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { api } from "@/lib/api";
import {
  clearStoredSession,
  decodeJwtPayload,
  readStoredSession,
  writeStoredSession,
  type StoredAuthUser,
  type StoredSession,
} from "@/lib/auth-storage";
import {
  AuthContext,
  type AuthContextValue,
  type LoginInput,
} from "./auth-context";

interface LoginResponse {
  accessToken: string;
  user: StoredAuthUser;
  isManager: boolean;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<StoredSession | null>(() =>
    readStoredSession(),
  );
  // Sem token, não há nada para validar — já nasce resolvido (evita
  // setState síncrono no corpo do efeito abaixo).
  const [isLoading, setIsLoading] = useState<boolean>(() =>
    Boolean(readStoredSession()?.token),
  );

  // GET /auth/me na montagem, limpando a sessão em 401 — sem isto, um token
  // expirado no localStorage renderiza todo o shell privado antes do
  // primeiro bounce para /login. Falta no Nexus.
  useEffect(() => {
    if (!session?.token) {
      return;
    }

    let active = true;

    api
      .get("/auth/me")
      .catch(() => {
        if (!active) return;
        clearStoredSession();
        setSession(null);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
    // Reroda também depois de login() trocar o token — validação extra
    // barata, não só na montagem.
  }, [session?.token]);

  const login = useCallback(async (input: LoginInput) => {
    const { data } = await api.post<LoginResponse>("/auth/login", input);

    const nextSession: StoredSession = {
      token: data.accessToken,
      user: data.user,
      isManager: data.isManager,
    };

    writeStoredSession(nextSession);
    setSession(nextSession);
  }, []);

  const logout = useCallback(() => {
    clearStoredSession();
    setSession(null);
  }, []);

  const clearFirstAccess = useCallback(() => {
    setSession((prev) => {
      if (!prev) return prev;
      const next = { ...prev, user: { ...prev.user, firstAccess: false } };
      writeStoredSession(next);
      return next;
    });
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user: session?.user ?? null,
      isManager: session?.isManager ?? false,
      // A permissão de dev não vem no corpo do login, só na claim do token.
      isDev: session?.token
        ? decodeJwtPayload(session.token)?.dev === true
        : false,
      isAuthenticated: Boolean(session?.token),
      isLoading,
      login,
      logout,
      clearFirstAccess,
    }),
    [session, isLoading, login, logout, clearFirstAccess],
  );

  return (
    <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
  );
}
