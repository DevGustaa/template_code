import { MASKED_VALUE, sanitizeAuditValue } from './sanitize-audit-value';

describe('sanitizeAuditValue', () => {
  it('mascara chaves sensíveis diretas', () => {
    expect(sanitizeAuditValue({ password: '123', name: 'Fulano' })).toEqual({
      password: MASKED_VALUE,
      name: 'Fulano',
    });
  });

  it('mascara variações de nome de chave (passwordHash, keyHash, token, secret)', () => {
    expect(
      sanitizeAuditValue({
        passwordHash: 'x',
        keyHash: 'y',
        token: 'z',
        secret: 'w',
      }),
    ).toEqual({
      passwordHash: MASKED_VALUE,
      keyHash: MASKED_VALUE,
      token: MASKED_VALUE,
      secret: MASKED_VALUE,
    });
  });

  it('recursa em objetos aninhados', () => {
    expect(sanitizeAuditValue({ user: { password: '123' } })).toEqual({
      user: { password: MASKED_VALUE },
    });
  });

  it('recursa em arrays', () => {
    expect(sanitizeAuditValue([{ password: '1' }, { password: '2' }])).toEqual([
      { password: MASKED_VALUE },
      { password: MASKED_VALUE },
    ]);
  });

  it('devolve valores primitivos e null sem alterar', () => {
    expect(sanitizeAuditValue(null)).toBeNull();
    expect(sanitizeAuditValue('texto')).toBe('texto');
    expect(sanitizeAuditValue(42)).toBe(42);
  });
});
