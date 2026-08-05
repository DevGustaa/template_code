import {
  ArgumentsHost,
  BadRequestException,
  HttpException,
} from '@nestjs/common';
import { AllExceptionsFilter } from './all-exceptions.filter';

describe('AllExceptionsFilter', () => {
  let filter: AllExceptionsFilter;
  let jsonMock: jest.Mock;
  let statusMock: jest.Mock;
  let setMock: jest.Mock;
  let response: { status: jest.Mock; json: jest.Mock; set: jest.Mock };

  const buildHost = (request: Record<string, unknown>): ArgumentsHost =>
    ({
      switchToHttp: () => ({
        getRequest: () => request,
        getResponse: () => response,
      }),
    }) as unknown as ArgumentsHost;

  beforeEach(() => {
    jsonMock = jest.fn();
    setMock = jest.fn();
    statusMock = jest.fn().mockReturnValue({ json: jsonMock });
    response = { status: statusMock, json: jsonMock, set: setMock };
    filter = new AllExceptionsFilter();
  });

  it('exceção desconhecida (não-HttpException) vira 500 INTERNAL_SERVER_ERROR', () => {
    const host = buildHost({ method: 'GET', url: '/boom', headers: {} });

    filter.catch(new Error('unexpected'), host);

    expect(statusMock).toHaveBeenCalledWith(500);
    expect(jsonMock).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: 500,
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Erro interno inesperado.',
        path: '/boom',
      }),
    );
  });

  it('HttpException simples usa a mensagem/status nativos e deriva o code do HttpStatus', () => {
    const host = buildHost({ method: 'GET', url: '/x', headers: {} });

    filter.catch(new HttpException('Não encontrado', 404), host);

    expect(statusMock).toHaveBeenCalledWith(404);
    expect(jsonMock).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: 404,
        code: 'NOT_FOUND',
        message: 'Não encontrado',
      }),
    );
  });

  it('ValidationPipe (BadRequestException com message array) junta as mensagens', () => {
    const host = buildHost({ method: 'POST', url: '/auth/login', headers: {} });

    filter.catch(new BadRequestException(['campo a', 'campo b']), host);

    expect(jsonMock).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'campo a; campo b' }),
    );
  });

  it('usa o code embutido no corpo quando presente (exceções de domínio)', () => {
    const host = buildHost({ method: 'POST', url: '/auth/login', headers: {} });

    filter.catch(
      new HttpException({ code: 'INVALID_CREDENTIALS', message: 'x' }, 401),
      host,
    );

    expect(jsonMock).toHaveBeenCalledWith(
      expect.objectContaining({ code: 'INVALID_CREDENTIALS' }),
    );
  });

  it('repassa Retry-After quando a exceção expõe retryAfterSeconds', () => {
    const host = buildHost({ method: 'POST', url: '/auth/login', headers: {} });
    class WithRetry extends HttpException {
      retryAfterSeconds = 30;
    }

    filter.catch(new WithRetry({ code: 'RATE_LIMITED' }, 429), host);

    expect(setMock).toHaveBeenCalledWith('Retry-After', '30');
  });

  it('não seta Retry-After quando a exceção não expõe retryAfterSeconds', () => {
    const host = buildHost({ method: 'GET', url: '/x', headers: {} });

    filter.catch(new HttpException('x', 400), host);

    expect(setMock).not.toHaveBeenCalled();
  });

  it('usa request.id (string) como requestId quando presente', () => {
    const host = buildHost({
      method: 'GET',
      url: '/x',
      headers: {},
      id: 'req-1',
    });

    filter.catch(new HttpException('x', 400), host);

    expect(jsonMock).toHaveBeenCalledWith(
      expect.objectContaining({ requestId: 'req-1' }),
    );
  });

  it('usa string vazia como requestId quando id é um objeto (nunca [object Object])', () => {
    const host = buildHost({ method: 'GET', url: '/x', headers: {}, id: {} });

    filter.catch(new HttpException('x', 400), host);

    expect(jsonMock).toHaveBeenCalledWith(
      expect.objectContaining({ requestId: '' }),
    );
  });

  it('usa originalUrl quando presente, senão url', () => {
    const host = buildHost({
      method: 'GET',
      url: '/fallback',
      originalUrl: '/original',
      headers: {},
    });

    filter.catch(new HttpException('x', 400), host);

    expect(jsonMock).toHaveBeenCalledWith(
      expect.objectContaining({ path: '/original' }),
    );
  });
});
