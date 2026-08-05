import { HttpException, HttpStatus } from '@nestjs/common';
import { isAxiosError } from 'axios';

export type NexusErrorLogLevel = 'warn' | 'error';

export interface MappedNexusError {
  exception: HttpException;
  level: NexusErrorLogLevel;
  /** Detalhe técnico para log — nunca é o que vai no corpo da resposta. */
  detail: string;
}

const GENERIC_CREDENTIALS_MESSAGE = 'Usuário ou senha inválidos.';
const PROVIDER_UNAVAILABLE_MESSAGE =
  'Serviço de autenticação indisponível no momento.';
const PROVIDER_ERROR_MESSAGE = 'Erro no serviço de autenticação.';
const RATE_LIMITED_MESSAGE = 'Muitas tentativas. Tente novamente em instantes.';

/**
 * Sinaliza para o AllExceptionsFilter que este 429 deve levar o header
 * Retry-After adiante — HttpException puro não carrega headers.
 */
export class RetryAfterHttpException extends HttpException {
  constructor(
    body: Record<string, unknown>,
    status: number,
    public readonly retryAfterSeconds?: number,
  ) {
    super(body, status);
  }
}

function unavailable(code: string, detail: string): MappedNexusError {
  return {
    exception: new HttpException(
      { code, message: PROVIDER_UNAVAILABLE_MESSAGE },
      HttpStatus.SERVICE_UNAVAILABLE,
    ),
    level: 'error',
    detail,
  };
}

function extractNexusMessage(data: unknown): string | undefined {
  if (data && typeof data === 'object' && 'message' in data) {
    const message = data.message;
    if (typeof message === 'string') return message;
    if (Array.isArray(message)) return message.join('; ');
  }
  return undefined;
}

function parseRetryAfter(headerValue: unknown): number | undefined {
  if (typeof headerValue !== 'string') return undefined;
  const seconds = Number(headerValue);
  return Number.isFinite(seconds) ? seconds : undefined;
}

/**
 * Função pura (sem DI, sem logger próprio) — devolve o que logar e o que
 * responder, mas não faz nenhum dos dois. Um caso por linha da tabela:
 *
 * | Situação                              | Nexus   | Devolve | Log   |
 * |----------------------------------------|---------|---------|-------|
 * | Sem resposta (ECONNREFUSED/timeout)     | —       | 503 IDENTITY_PROVIDER_UNAVAILABLE  | error |
 * | Service key inválida                    | 401/403 | 503 IDENTITY_PROVIDER_MISCONFIGURED | error |
 * | Demais 403 (senha errada, sem acesso…)  | 403     | 401 INVALID_CREDENTIALS | warn |
 * | Rate limit                              | 429     | 429 (Retry-After repassado) | warn |
 * | 5xx                                     | 5xx     | 502 IDENTITY_PROVIDER_ERROR | error |
 *
 * Duas regras que valem para toda a tabela: (1) nunca repassar a mensagem
 * do Nexus adiante — ele distingue "app inativo" de "sem acesso" de "senha
 * errada", e isso é oráculo de enumeração; tudo colapsa na mensagem
 * genérica acima. (2) misconfiguração nunca é 4xx — service key quebrada é
 * bug nosso, não do usuário; 401 faria a pessoa redigitar a senha para
 * sempre, sem nunca resolver.
 */
export function mapNexusError(error: unknown): MappedNexusError {
  if (!isAxiosError(error)) {
    return unavailable(
      'IDENTITY_PROVIDER_UNAVAILABLE',
      `Erro inesperado ao chamar o Nexus: ${String(error)}`,
    );
  }

  if (!error.response) {
    return unavailable(
      'IDENTITY_PROVIDER_UNAVAILABLE',
      `Nexus inalcançável (${error.code ?? 'sem código'}): ${error.message}`,
    );
  }

  const status: number = error.response.status;
  const data: unknown = error.response.data;
  const headers = error.response.headers;
  const nexusMessage = extractNexusMessage(data);

  const isServiceKeyRejected =
    status === 401 ||
    (status === 403 && /service key/i.test(nexusMessage ?? ''));

  if (isServiceKeyRejected) {
    return unavailable(
      'IDENTITY_PROVIDER_MISCONFIGURED',
      `Nexus rejeitou a service key (status ${status}): ${nexusMessage ?? 'sem mensagem'}`,
    );
  }

  if (status === 403) {
    return {
      exception: new HttpException(
        { code: 'INVALID_CREDENTIALS', message: GENERIC_CREDENTIALS_MESSAGE },
        HttpStatus.UNAUTHORIZED,
      ),
      level: 'warn',
      detail: `Nexus negou acesso (403): ${nexusMessage ?? 'sem mensagem'}`,
    };
  }

  if (status === 429) {
    const retryAfterSeconds = parseRetryAfter(headers?.['retry-after']);

    return {
      exception: new RetryAfterHttpException(
        {
          code: 'IDENTITY_PROVIDER_RATE_LIMITED',
          message: RATE_LIMITED_MESSAGE,
        },
        HttpStatus.TOO_MANY_REQUESTS,
        retryAfterSeconds,
      ),
      level: 'warn',
      detail: `Nexus aplicou rate limit (429), retry-after=${retryAfterSeconds ?? 'n/a'}`,
    };
  }

  // 5xx e qualquer outro status inesperado — o Nexus não devia responder
  // isso, mas se responder, é erro do provedor, não das credenciais.
  return {
    exception: new HttpException(
      { code: 'IDENTITY_PROVIDER_ERROR', message: PROVIDER_ERROR_MESSAGE },
      HttpStatus.BAD_GATEWAY,
    ),
    level: 'error',
    detail: `Nexus retornou status ${status}: ${nexusMessage ?? 'sem mensagem'}`,
  };
}
