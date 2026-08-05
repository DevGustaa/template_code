import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import type { AuthenticatedUser } from './authenticated-user.type';

interface RequestWithUser {
  user?: AuthenticatedUser;
}

/**
 * Disponível para uso opcional — `dev` é uma flag global do Nexus, não
 * ligada a este app. Para gatear telas/ações deste app, prefira
 * `ManagerGuard`/`RequireManager()`.
 */
@Injectable()
export class DevGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<RequestWithUser>();

    if (!request.user?.isDev) {
      throw new ForbiddenException(
        'Apenas usuários com permissão de desenvolvedor podem executar esta ação.',
      );
    }

    return true;
  }
}
