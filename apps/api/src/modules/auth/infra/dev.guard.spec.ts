import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { DevGuard } from './dev.guard';

describe('DevGuard', () => {
  const buildContext = (user: unknown): ExecutionContext =>
    ({
      switchToHttp: () => ({ getRequest: () => ({ user }) }),
    }) as unknown as ExecutionContext;

  it('permite quando user.isDev é true', () => {
    const guard = new DevGuard();
    expect(guard.canActivate(buildContext({ isDev: true }))).toBe(true);
  });

  it('lança ForbiddenException quando isDev é false', () => {
    const guard = new DevGuard();
    expect(() => guard.canActivate(buildContext({ isDev: false }))).toThrow(
      ForbiddenException,
    );
  });

  it('lança ForbiddenException quando não há user', () => {
    const guard = new DevGuard();
    expect(() => guard.canActivate(buildContext(undefined))).toThrow(
      ForbiddenException,
    );
  });
});
