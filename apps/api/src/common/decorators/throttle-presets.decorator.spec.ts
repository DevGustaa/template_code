import 'reflect-metadata';
import {
  ThrottleAuth,
  ThrottleSensitive,
  ThrottleWrite,
} from './throttle-presets.decorator';

// Chaves de metadata usadas internamente pelo @nestjs/throttler (throttler.constants.ts).
// Testar contra elas garante que os nomes das camadas ('burst'/'sustained') batem com
// os registrados no ThrottlerModule (app.module.ts) — divergência aqui é silenciosa:
// o guard simplesmente ignora o override e aplica só os limites globais.
const THROTTLER_LIMIT = 'THROTTLER:LIMIT';
const THROTTLER_TTL = 'THROTTLER:TTL';

class Dummy {
  @ThrottleWrite()
  write() {}

  @ThrottleSensitive()
  sensitive() {}

  @ThrottleAuth()
  auth() {}
}

// `methodOf('write')` acessado direto dispara @typescript-eslint/unbound-method.
// Aqui só precisamos da referência da função (alvo do metadata), nunca chamá-la.
const methodOf = (name: 'write' | 'sensitive' | 'auth'): object =>
  Object.getOwnPropertyDescriptor(Dummy.prototype, name)!.value as object;

describe('throttle presets', () => {
  it('ThrottleWrite aperta apenas a camada sustained', () => {
    expect(
      Reflect.getMetadata(THROTTLER_LIMIT + 'sustained', methodOf('write')),
    ).toBe(30);
    expect(
      Reflect.getMetadata(THROTTLER_TTL + 'sustained', methodOf('write')),
    ).toBe(60000);
    expect(
      Reflect.getMetadata(THROTTLER_LIMIT + 'burst', methodOf('write')),
    ).toBeUndefined();
  });

  it('ThrottleSensitive aperta burst e sustained', () => {
    expect(
      Reflect.getMetadata(THROTTLER_LIMIT + 'burst', methodOf('sensitive')),
    ).toBe(5);
    expect(
      Reflect.getMetadata(THROTTLER_TTL + 'burst', methodOf('sensitive')),
    ).toBe(1000);
    expect(
      Reflect.getMetadata(THROTTLER_LIMIT + 'sustained', methodOf('sensitive')),
    ).toBe(10);
    expect(
      Reflect.getMetadata(THROTTLER_TTL + 'sustained', methodOf('sensitive')),
    ).toBe(60000);
  });

  it('ThrottleAuth aperta burst e sustained com limites mais baixos', () => {
    expect(
      Reflect.getMetadata(THROTTLER_LIMIT + 'burst', methodOf('auth')),
    ).toBe(3);
    expect(Reflect.getMetadata(THROTTLER_TTL + 'burst', methodOf('auth'))).toBe(
      1000,
    );
    expect(
      Reflect.getMetadata(THROTTLER_LIMIT + 'sustained', methodOf('auth')),
    ).toBe(5);
    expect(
      Reflect.getMetadata(THROTTLER_TTL + 'sustained', methodOf('auth')),
    ).toBe(60000);
  });
});
