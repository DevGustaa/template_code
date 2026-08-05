const SENSITIVE_KEY_PATTERN = /password|passwordhash|keyhash|token|secret/i;

export const MASKED_VALUE = '[oculto]';

/**
 * Mascara valores de chaves sensíveis em snapshots de auditoria.
 *
 * Os snapshots (`previousValue`, `newValue`, `metadata`) são cópias parciais de
 * entidades e podem carregar hash de senha ou de token. Como a tela de
 * relatórios expõe esse JSON, o mascaramento acontece na resposta — o valor
 * gravado no banco não é alterado.
 */
export function sanitizeAuditValue<T>(value: T): T {
  if (Array.isArray(value)) {
    return (value as unknown[]).map((item) => sanitizeAuditValue(item)) as T;
  }

  if (value === null || typeof value !== 'object') {
    return value;
  }

  const entries = Object.entries(value as Record<string, unknown>).map(
    ([key, nested]) =>
      SENSITIVE_KEY_PATTERN.test(key)
        ? [key, MASKED_VALUE]
        : [key, sanitizeAuditValue(nested)],
  );

  return Object.fromEntries(entries) as T;
}
