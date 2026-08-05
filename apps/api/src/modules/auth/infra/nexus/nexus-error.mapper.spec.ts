import { HttpStatus } from '@nestjs/common';
import type { AxiosError } from 'axios';
import { mapNexusError, RetryAfterHttpException } from './nexus-error.mapper';

function axiosError(partial: Partial<AxiosError>): unknown {
  return {
    isAxiosError: true,
    name: 'AxiosError',
    message: 'request failed',
    toJSON: () => ({}),
    ...partial,
  };
}

describe('mapNexusError', () => {
  it('erro que não é do axios -> 503 IDENTITY_PROVIDER_UNAVAILABLE, log error', () => {
    const result = mapNexusError(new Error('boom'));

    expect(result.exception.getStatus()).toBe(HttpStatus.SERVICE_UNAVAILABLE);
    expect(result.exception.getResponse()).toMatchObject({
      code: 'IDENTITY_PROVIDER_UNAVAILABLE',
    });
    expect(result.level).toBe('error');
  });

  it('sem response (ECONNREFUSED) -> 503 IDENTITY_PROVIDER_UNAVAILABLE, log error', () => {
    const result = mapNexusError(
      axiosError({ code: 'ECONNREFUSED', response: undefined }),
    );

    expect(result.exception.getStatus()).toBe(HttpStatus.SERVICE_UNAVAILABLE);
    expect(result.exception.getResponse()).toMatchObject({
      code: 'IDENTITY_PROVIDER_UNAVAILABLE',
    });
    expect(result.level).toBe('error');
    expect(result.detail).toContain('ECONNREFUSED');
  });

  it('sem response (timeout/ECONNABORTED) -> 503 IDENTITY_PROVIDER_UNAVAILABLE', () => {
    const result = mapNexusError(
      axiosError({ code: 'ECONNABORTED', response: undefined }),
    );

    expect(result.exception.getStatus()).toBe(HttpStatus.SERVICE_UNAVAILABLE);
  });

  it('401 -> 503 IDENTITY_PROVIDER_MISCONFIGURED (service key rejeitada), log error', () => {
    const result = mapNexusError(
      axiosError({
        response: {
          status: 401,
          data: { message: 'Service key ausente ou inválida.' },
          headers: {},
        } as never,
      }),
    );

    expect(result.exception.getStatus()).toBe(HttpStatus.SERVICE_UNAVAILABLE);
    expect(result.exception.getResponse()).toMatchObject({
      code: 'IDENTITY_PROVIDER_MISCONFIGURED',
    });
    expect(result.level).toBe('error');
  });

  it('403 com mensagem "service key" -> 503 IDENTITY_PROVIDER_MISCONFIGURED', () => {
    const result = mapNexusError(
      axiosError({
        response: {
          status: 403,
          data: { message: 'Service key não autorizada para este app.' },
          headers: {},
        } as never,
      }),
    );

    expect(result.exception.getResponse()).toMatchObject({
      code: 'IDENTITY_PROVIDER_MISCONFIGURED',
    });
  });

  it('demais 403 (senha errada, sem acesso...) -> 401 INVALID_CREDENTIALS genérico, log warn', () => {
    const result = mapNexusError(
      axiosError({
        response: {
          status: 403,
          data: { message: 'Aplicação inativa.' },
          headers: {},
        } as never,
      }),
    );

    expect(result.exception.getStatus()).toBe(HttpStatus.UNAUTHORIZED);
    expect(result.exception.getResponse()).toEqual({
      code: 'INVALID_CREDENTIALS',
      message: 'Usuário ou senha inválidos.',
    });
    expect(result.level).toBe('warn');
    // regra 1: a mensagem do Nexus nunca vaza para o corpo da resposta,
    // só para o log.
    expect(
      (result.exception.getResponse() as { message: string }).message,
    ).not.toContain('inativa');
    expect(result.detail).toContain('inativa');
  });

  it('429 -> 429 com Retry-After repassado, log warn', () => {
    const result = mapNexusError(
      axiosError({
        response: {
          status: 429,
          data: {},
          headers: { 'retry-after': '30' },
        } as never,
      }),
    );

    expect(result.exception.getStatus()).toBe(HttpStatus.TOO_MANY_REQUESTS);
    expect(result.exception).toBeInstanceOf(RetryAfterHttpException);
    expect(
      (result.exception as RetryAfterHttpException).retryAfterSeconds,
    ).toBe(30);
    expect(result.level).toBe('warn');
  });

  it('429 sem header Retry-After -> retryAfterSeconds undefined', () => {
    const result = mapNexusError(
      axiosError({ response: { status: 429, data: {}, headers: {} } as never }),
    );

    expect(
      (result.exception as RetryAfterHttpException).retryAfterSeconds,
    ).toBeUndefined();
  });

  it('5xx -> 502 IDENTITY_PROVIDER_ERROR, log error', () => {
    const result = mapNexusError(
      axiosError({
        response: { status: 500, data: {}, headers: {} } as never,
      }),
    );

    expect(result.exception.getStatus()).toBe(HttpStatus.BAD_GATEWAY);
    expect(result.exception.getResponse()).toMatchObject({
      code: 'IDENTITY_PROVIDER_ERROR',
    });
    expect(result.level).toBe('error');
  });

  it('status inesperado (ex.: 418) -> 502 IDENTITY_PROVIDER_ERROR', () => {
    const result = mapNexusError(
      axiosError({
        response: { status: 418, data: {}, headers: {} } as never,
      }),
    );

    expect(result.exception.getStatus()).toBe(HttpStatus.BAD_GATEWAY);
  });

  it('extrai a mensagem do Nexus quando é um array (class-validator)', () => {
    const result = mapNexusError(
      axiosError({
        response: {
          status: 403,
          data: { message: ['app inativo', 'sem acesso'] },
          headers: {},
        } as never,
      }),
    );

    expect(result.detail).toContain('app inativo; sem acesso');
  });
});
