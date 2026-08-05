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
 * `isManager` vem de UserAppAccess.isManager *deste* app — não da flag
 * global `dev` do Nexus (ver DevGuard). É a semântica certa para telas como
 * a de log: quase nenhum usuário de app-folha é dev, então gatear por dev
 * deixaria a tela invisível até para os gestores do próprio app.
 */
@Injectable()
export class ManagerGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<RequestWithUser>();

    if (!request.user?.isManager) {
      throw new ForbiddenException('Apenas gestores podem executar esta ação.');
    }

    return true;
  }
}
