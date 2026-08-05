import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { ManagerGuard } from './manager.guard';

describe('ManagerGuard', () => {
  const buildContext = (user: unknown): ExecutionContext =>
    ({
      switchToHttp: () => ({ getRequest: () => ({ user }) }),
    }) as unknown as ExecutionContext;

  it('permite quando user.isManager é true', () => {
    const guard = new ManagerGuard();
    expect(guard.canActivate(buildContext({ isManager: true }))).toBe(true);
  });

  it('lança ForbiddenException quando isManager é false', () => {
    const guard = new ManagerGuard();
    expect(() => guard.canActivate(buildContext({ isManager: false }))).toThrow(
      ForbiddenException,
    );
  });

  it('lança ForbiddenException quando não há user', () => {
    const guard = new ManagerGuard();
    expect(() => guard.canActivate(buildContext(undefined))).toThrow(
      ForbiddenException,
    );
  });
});
