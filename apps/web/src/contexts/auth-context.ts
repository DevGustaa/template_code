// src/contexts/auth-context.ts
import { createContext } from "react";
import type { StoredAuthUser } from "@/lib/auth-storage";

export interface LoginInput {
  login: string;
  password: string;
  loginType: "email" | "coren" | "crm" | "cpf";
}

export interface AuthContextValue {
  user: StoredAuthUser | null;
  isManager: boolean;
  isDev: boolean;
  isAuthenticated: boolean;
  /** true enquanto GET /auth/me na montagem ainda não respondeu. */
  isLoading: boolean;
  login: (input: LoginInput) => Promise<void>;
  logout: () => void;
  /** Chamado depois que o usuário cadastra a nova senha no primeiro acesso. */
  clearFirstAccess: () => void;
}

export const AuthContext = createContext<AuthContextValue | undefined>(
  undefined,
);
