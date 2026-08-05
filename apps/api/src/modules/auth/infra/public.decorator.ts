import { applyDecorators, SetMetadata } from '@nestjs/common';
import {
  ApiAccess,
  ApiAccessLevel,
} from '../../../common/decorators/api-access-level.decorator';

export const IS_PUBLIC_KEY = 'isPublic';

/**
 * Libera a rota do JwtAuthGuard global E documenta no Swagger, juntos —
 * inverso do Nexus, que protege por exceção (`@UseGuards`). Aqui o guard é
 * global e `@Public()` é a exceção: esquecer significa 401 barulhento, pego
 * no primeiro clique, não um endpoint aberto e silencioso.
 */
export const Public = () =>
  applyDecorators(
    SetMetadata(IS_PUBLIC_KEY, true),
    ApiAccessLevel(ApiAccess.PUBLIC),
  );
