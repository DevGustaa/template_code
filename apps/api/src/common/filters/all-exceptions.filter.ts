import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Request, Response } from 'express';

interface ErrorEnvelope {
  statusCode: number;
  code: string;
  message: string;
  requestId: string;
  timestamp: string;
  path: string;
}

/**
 * Envelope padronizado para todo erro que sai da API — inclusive os que o
 * Nest gera sozinho (404 de rota inexistente, erro não tratado etc.), que
 * sem este filtro sairiam no formato default do Nest, inconsistente com o
 * resto da API.
 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const { statusCode, code, message } = this.resolve(exception);

    const envelope: ErrorEnvelope = {
      statusCode,
      code,
      message,
      requestId: this.stringifyRequestId(request.id),
      timestamp: new Date().toISOString(),
      path: request.originalUrl ?? request.url,
    };

    // HttpStatus.INTERNAL_SERVER_ERROR (500) comparado como número puro —
    // statusCode nunca é tipado como HttpStatus (Nest devolve number puro).
    if (statusCode >= 500) {
      this.logger.error(
        `${request.method} ${envelope.path} -> ${statusCode} ${code}`,
        exception instanceof Error ? exception.stack : undefined,
      );
    }

    this.applyRetryAfter(response, exception);
    response.status(statusCode).json(envelope);
  }

  /** pino-http tipa request.id como `number | string | object`. */
  private stringifyRequestId(id: unknown): string {
    if (typeof id === 'string' || typeof id === 'number') {
      return String(id);
    }
    return '';
  }

  /**
   * HttpException não carrega headers — exceções que precisam de
   * Retry-After (ex.: RetryAfterHttpException, do nexus-error.mapper)
   * expõem `retryAfterSeconds` e o filtro repassa, sem acoplar no tipo
   * concreto.
   */
  private applyRetryAfter(response: Response, exception: unknown): void {
    if (
      exception &&
      typeof exception === 'object' &&
      'retryAfterSeconds' in exception
    ) {
      const retryAfterSeconds = exception.retryAfterSeconds;

      if (typeof retryAfterSeconds === 'number') {
        response.set('Retry-After', String(retryAfterSeconds));
      }
    }
  }

  private resolve(exception: unknown): {
    statusCode: number;
    code: string;
    message: string;
  } {
    if (exception instanceof HttpException) {
      const statusCode = exception.getStatus();
      const body = exception.getResponse();

      return {
        statusCode,
        code: this.deriveCode(body, statusCode),
        message: this.extractMessage(body, exception.message),
      };
    }

    return {
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      code: 'INTERNAL_SERVER_ERROR',
      message: 'Erro interno inesperado.',
    };
  }

  /** class-validator (ValidationPipe) devolve `message` como array de strings. */
  private extractMessage(body: unknown, fallback: string): string {
    if (typeof body === 'string') {
      return body;
    }

    if (body && typeof body === 'object' && 'message' in body) {
      const message = body.message;

      if (typeof message === 'string') {
        return message;
      }
      if (Array.isArray(message)) {
        return message.join('; ');
      }
    }

    return fallback;
  }

  /**
   * Exceções de domínio (ex.: nexus-error.mapper) embutem um `code` próprio
   * no corpo — prevalece sobre o fallback derivado do HttpStatus.
   */
  private deriveCode(body: unknown, statusCode: number): string {
    if (body && typeof body === 'object' && 'code' in body) {
      const code = body.code;
      if (typeof code === 'string' && code.length > 0) {
        return code;
      }
    }

    return HttpStatus[statusCode] ?? 'UNKNOWN_ERROR';
  }
}
