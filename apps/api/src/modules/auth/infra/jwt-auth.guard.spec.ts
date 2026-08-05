import { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtAuthGuard } from './jwt-auth.guard';

interface ParentGuard {
  canActivate: (context: ExecutionContext) => boolean;
}

describe('JwtAuthGuard', () => {
  const buildContext = (): ExecutionContext =>
    ({
      getHandler: () => ({}),
      getClass: () => ({}),
      switchToHttp: () => ({
        getRequest: () => ({}),
        getResponse: () => ({}),
      }),
    }) as unknown as ExecutionContext;

  const parentProto = Object.getPrototypeOf(
    JwtAuthGuard.prototype,
  ) as ParentGuard;

  it('libera direto (sem tocar no super) quando @Public() está presente', () => {
    const reflector = { getAllAndOverride: jest.fn().mockReturnValue(true) };
    const guard = new JwtAuthGuard(reflector as unknown as Reflector);

    const superCanActivate = jest.spyOn(parentProto, 'canActivate');

    expect(guard.canActivate(buildContext())).toBe(true);
    expect(superCanActivate).not.toHaveBeenCalled();

    superCanActivate.mockRestore();
  });

  it('delega para o AuthGuard(jwt) quando não é @Public()', () => {
    const reflector = { getAllAndOverride: jest.fn().mockReturnValue(false) };
    const guard = new JwtAuthGuard(reflector as unknown as Reflector);

    const superCanActivate = jest
      .spyOn(parentProto, 'canActivate')
      .mockReturnValue(true);

    const result = guard.canActivate(buildContext());

    expect(result).toBe(true);
    expect(superCanActivate).toHaveBeenCalled();

    superCanActivate.mockRestore();
  });
});
