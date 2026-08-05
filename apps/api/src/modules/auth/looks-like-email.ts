const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * O Nexus não garante e-mail para todo usuário (CPF é a credencial
 * garantida) e `username` no payload/resposta pode ser um ou outro — usado
 * para não gravar um CPF no lugar de actor_email no audit log.
 */
export function looksLikeEmail(value: string): boolean {
  return EMAIL_PATTERN.test(value);
}
