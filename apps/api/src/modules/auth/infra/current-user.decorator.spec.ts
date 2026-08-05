import { ExecutionContext } from '@nestjs/common';
import { getCurrentUser } from './current-user.decorator';
import type { AuthenticatedUser } from './authenticated-user.type';

describe('CurrentUser', () => {
  it('devolve request.user a partir do ExecutionContext', () => {
    const user: AuthenticatedUser = {
      userId: 'user-1',
      username: 'fulano@hgf.com',
      name: 'Fulano',
      appId: 'app-uuid',
      isManager: true,
      isDev: false,
    };

    const context = {
      switchToHttp: () => ({ getRequest: () => ({ user }) }),
    } as unknown as ExecutionContext;

    expect(getCurrentUser(undefined, context)).toBe(user);
  });
});
