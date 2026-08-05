import 'reflect-metadata';
import { ApiAccess, ApiAccessLevel } from './api-access-level.decorator';

// Chaves de metadata internas do @nestjs/swagger (constants.ts) — não
// importáveis diretamente (o pacote restringe deep imports via "exports").
const API_OPERATION_KEY = 'swagger/apiOperation';
const API_RESPONSE_KEY = 'swagger/apiResponse';

class Dummy {
  @ApiAccessLevel(ApiAccess.PUBLIC)
  publicRoute() {}

  @ApiAccessLevel(ApiAccess.AUTHENTICATED)
  authenticatedRoute() {}

  @ApiAccessLevel(ApiAccess.MANAGER)
  managerRoute() {}

  @ApiAccessLevel(ApiAccess.DEV)
  devRoute() {}
}

const methodOf = (
  name: 'publicRoute' | 'authenticatedRoute' | 'managerRoute' | 'devRoute',
): object =>
  Object.getOwnPropertyDescriptor(Dummy.prototype, name)!.value as object;

const apiOperationMetadata = (
  target: object,
): { description?: string } | undefined =>
  Reflect.getMetadata(API_OPERATION_KEY, target) as
    { description?: string } | undefined;

const apiResponseMetadata = (target: object): Record<string, unknown> =>
  (Reflect.getMetadata(API_RESPONSE_KEY, target) as Record<string, unknown>) ??
  {};

describe('ApiAccessLevel', () => {
  it('PUBLIC não documenta 401 nem 403', () => {
    const target = methodOf('publicRoute');
    expect(apiOperationMetadata(target)?.description).toContain('público');
    expect(apiResponseMetadata(target)).toEqual({});
  });

  it('AUTHENTICATED documenta 401 mas não 403', () => {
    const target = methodOf('authenticatedRoute');
    expect(apiOperationMetadata(target)?.description).toContain('autenticado');
    const responses = apiResponseMetadata(target);
    expect(responses).toHaveProperty('401');
    expect(responses).not.toHaveProperty('403');
  });

  it('MANAGER documenta 401 e 403 (Gestor)', () => {
    const target = methodOf('managerRoute');
    expect(apiOperationMetadata(target)?.description).toContain('Gestor');
    const responses = apiResponseMetadata(target);
    expect(responses).toHaveProperty('401');
    expect(responses).toHaveProperty('403');
  });

  it('DEV documenta 401 e 403 (Dev)', () => {
    const target = methodOf('devRoute');
    expect(apiOperationMetadata(target)?.description).toContain('Dev');
    const responses = apiResponseMetadata(target);
    expect(responses).toHaveProperty('401');
    expect(responses).toHaveProperty('403');
  });
});
