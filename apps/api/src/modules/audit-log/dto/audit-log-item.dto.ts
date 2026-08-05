import { AuditLogEntity } from '../entities/audit-log.entity';

/**
 * Item de log pronto para leitura. Diferente do Nexus, `actorName` e
 * `entityLabel` já vêm gravados na linha (ver audit-log.entity.ts) — nada
 * aqui é resolvido por lookup. `appName` é constante (APP_NAME), porque
 * este app não é multi-tenant como o Nexus.
 */
export type AuditLogItem = AuditLogEntity & {
  appName: string;
};
