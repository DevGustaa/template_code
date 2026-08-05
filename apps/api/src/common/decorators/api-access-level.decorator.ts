import { applyDecorators } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiOperation,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';

export enum ApiAccess {
  PUBLIC = 'PUBLIC',
  AUTHENTICATED = 'AUTHENTICATED',
  DEV = 'DEV',
  MANAGER = 'MANAGER',
}

const ACCESS_DESCRIPTION: Record<ApiAccess, string> = {
  [ApiAccess.PUBLIC]: '🔓 **Acesso:** público (sem autenticação necessária)',
  [ApiAccess.AUTHENTICATED]: '🔒 **Acesso:** requer usuário autenticado (JWT)',
  [ApiAccess.DEV]:
    '🔒 **Acesso:** requer usuário autenticado com permissão de **Dev**',
  [ApiAccess.MANAGER]:
    '🔒 **Acesso:** requer usuário autenticado com permissão de **Gestor**',
};

/**
 * Documenta no Swagger o nível de acesso exigido pelo endpoint (Public,
 * Authenticated, Dev ou Manager), refletindo os guards (JwtAuthGuard,
 * ManagerGuard, DevGuard) já aplicados na rota.
 */
export function ApiAccessLevel(level: ApiAccess) {
  const decorators = [ApiOperation({ description: ACCESS_DESCRIPTION[level] })];

  if (level !== ApiAccess.PUBLIC) {
    decorators.push(
      ApiBearerAuth(),
      ApiUnauthorizedResponse({
        description: 'Token JWT ausente, inválido ou expirado',
      }),
    );
  }

  if (level === ApiAccess.MANAGER || level === ApiAccess.DEV) {
    decorators.push(
      ApiForbiddenResponse({
        description: `Usuário autenticado sem permissão de ${level === ApiAccess.MANAGER ? 'Gestor' : 'Dev'}`,
      }),
    );
  }

  return applyDecorators(...decorators);
}
