import { Throttle } from '@nestjs/throttler';

/**
 * Escrita (POST/PATCH/PUT/DELETE) — herda a camada `burst` global e aperta
 * apenas a `sustained`.
 */
export const ThrottleWrite = () =>
  Throttle({ sustained: { limit: 30, ttl: 60000 } });

/**
 * Rotas sensíveis: troca de senha, first-access.
 */
export const ThrottleSensitive = () =>
  Throttle({
    burst: { limit: 5, ttl: 1000 },
    sustained: { limit: 10, ttl: 60000 },
  });

/**
 * Login (`POST /auth/login`) — aplicado na borda, onde o IP real do browser
 * existe (ver B3: o Nexus não consegue distinguir usuários atrás do BFF).
 */
export const ThrottleAuth = () =>
  Throttle({
    burst: { limit: 3, ttl: 1000 },
    sustained: { limit: 5, ttl: 60000 },
  });
