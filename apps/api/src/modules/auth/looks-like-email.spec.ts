import { looksLikeEmail } from './looks-like-email';

describe('looksLikeEmail', () => {
  it('reconhece um e-mail válido', () => {
    expect(looksLikeEmail('fulano@hgf.com')).toBe(true);
  });

  it('rejeita um CPF', () => {
    expect(looksLikeEmail('11144477735')).toBe(false);
  });

  it('rejeita string vazia', () => {
    expect(looksLikeEmail('')).toBe(false);
  });
});
