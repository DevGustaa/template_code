/**
 * Fonte única de ações e tipos de entidade auditáveis — `as const` (não enum
 * TS) pelo mesmo motivo do front (`erasableSyntaxOnly` do tsconfig.app.json):
 * mesmo idioma dos dois lados, sem tradução na borda.
 *
 * `action`/`entity_type` são varchar(64) no banco, não enum do Postgres —
 * ver audit-log.entity.ts para o porquê. A validação mora aqui e em mais
 * duas camadas (ListAuditLogQueryDto via @IsIn, e o getLog do service).
 *
 * 👇 ações do seu domínio entram aqui. Sem migration.
 */
export const AuditAction = {
  LOGIN_SUCCEEDED: 'login_succeeded',
  PASSWORD_CHANGED: 'password_changed',
} as const;
export type AuditAction = (typeof AuditAction)[keyof typeof AuditAction];

export const AuditEntityType = {
  USER: 'user',
} as const;
export type AuditEntityType =
  (typeof AuditEntityType)[keyof typeof AuditEntityType];
