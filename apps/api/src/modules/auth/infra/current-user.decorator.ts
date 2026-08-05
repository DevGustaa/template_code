import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';
import type { AuthenticatedUser } from './authenticated-user.type';

// Exportada separadamente para ser testável sem precisar de uma requisição
// HTTP real — createParamDecorator() embrulha isto numa camada opaca do Nest.
export const getCurrentUser = (
  _: unknown,
  ctx: ExecutionContext,
): AuthenticatedUser => {
  const request = ctx
    .switchToHttp()
    .getRequest<Request & { user: AuthenticatedUser }>();
  return request.user;
};

export const CurrentUser = createParamDecorator(getCurrentUser);
