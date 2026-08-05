// src/services/audit-log/audit-log.interface.ts
// Objetos `as const` em vez de `enum`: erasableSyntaxOnly (tsconfig.app.json)
// proíbe enums do TypeScript — mesmo idioma do backend (audit-actions.ts).
export const AuditAction = {
  LOGIN_SUCCEEDED: "login_succeeded",
  PASSWORD_CHANGED: "password_changed",
} as const;

export type AuditAction = (typeof AuditAction)[keyof typeof AuditAction];

export const AuditEntityType = {
  USER: "user",
} as const;

export type AuditEntityType =
  (typeof AuditEntityType)[keyof typeof AuditEntityType];

export interface AuditLog {
  // Necessário para satisfazer o constraint genérico de TableList<T extends
  // Record<string, unknown>> do design system.
  [key: string]: unknown;
  id: string;
  action: AuditAction;
  entityType: AuditEntityType;
  entityId: string;
  /** Já vem resolvido do backend — sem lookup, sem tabela local de entidades. */
  entityLabel: string | null;
  actorId: string | null;
  actorName: string | null;
  /** null quando o usuário não tem e-mail (CPF é a credencial garantida). */
  actorEmail: string | null;
  /** Fixo (APP_NAME) — este app não é multi-tenant como o Nexus. */
  appName: string;
  previousValue: Record<string, unknown> | null;
  newValue: Record<string, unknown> | null;
  metadata: Record<string, unknown> | null;
  ipAddress: string | null;
  createdAt: string;
}

export interface PaginatedResult<T> {
  data: T[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface ListAuditLogParams {
  action?: AuditAction;
  entityId?: string;
  actorId?: string;
  entityType?: AuditEntityType;
  startDate?: string;
  endDate?: string;
  page?: number;
  limit?: number;
}

export type ListAuditLogResult = PaginatedResult<AuditLog>;
