// src/lib/auth-storage.ts
const AUTH_STORAGE_KEY = "template_code.auth.v1";

export interface StoredAuthUser {
  username: string;
  name: string;
  firstAccess: boolean;
}

export interface StoredSession {
  token: string;
  user: StoredAuthUser;
  isManager: boolean;
}

export function readStoredSession(): StoredSession | null {
  const raw = localStorage.getItem(AUTH_STORAGE_KEY);
  if (!raw) return null;

  try {
    return JSON.parse(raw) as StoredSession;
  } catch {
    return null;
  }
}

export function writeStoredSession(session: StoredSession): void {
  localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(session));
}

export function clearStoredSession(): void {
  localStorage.removeItem(AUTH_STORAGE_KEY);
}

export interface JwtPayload {
  sub: string;
  username: string;
  name: string;
  appId: string;
  isManager: boolean;
  dev: boolean;
  exp: number;
}

/**
 * Lê o payload do JWT sem validar a assinatura — usado só para decidir o
 * que mostrar na interface (ex.: a claim `dev`, que não vem no corpo do
 * login). Quem autoriza de fato é o backend (DevGuard/ManagerGuard).
 */
export function decodeJwtPayload(token: string): JwtPayload | null {
  try {
    const [, payload] = token.split(".");
    if (!payload) return null;

    const base64 = payload.replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(atob(base64)) as JwtPayload;
  } catch {
    return null;
  }
}
