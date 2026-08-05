import { UnauthorizedException } from '@nestjs/common';
import type { Request } from 'express';
import { AuthController } from './auth.controller';
import { LoginUseCase } from '../use-cases/login.use-case';
import { ChangeFirstPasswordUseCase } from '../use-cases/change-first-password.use-case';
import type { AuthenticatedUser } from '../infra/authenticated-user.type';

describe('AuthController', () => {
  let controller: AuthController;
  let loginUseCase: Partial<Record<keyof LoginUseCase, jest.Mock>>;
  let changeFirstPasswordUseCase: Partial<
    Record<keyof ChangeFirstPasswordUseCase, jest.Mock>
  >;

  const user: AuthenticatedUser = {
    userId: 'user-1',
    username: 'fulano@hgf.com',
    name: 'Fulano',
    appId: 'app-uuid',
    isManager: true,
    isDev: false,
  };

  beforeEach(() => {
    loginUseCase = { execute: jest.fn() };
    changeFirstPasswordUseCase = { execute: jest.fn() };

    controller = new AuthController(
      loginUseCase as unknown as LoginUseCase,
      changeFirstPasswordUseCase as unknown as ChangeFirstPasswordUseCase,
    );
  });

  describe('login', () => {
    it('repassa o dto e o IP real do request para o use-case', async () => {
      loginUseCase.execute!.mockResolvedValue({ accessToken: 't' });
      const dto = {
        login: 'a@b.c',
        password: 'x',
        loginType: 'email' as const,
      };
      const request = { ip: '9.9.9.9' } as Request;

      const result = await controller.login(dto, request);

      expect(loginUseCase.execute).toHaveBeenCalledWith(dto, '9.9.9.9');
      expect(result).toEqual({ accessToken: 't' });
    });

    it('usa "unknown" quando request.ip está ausente', async () => {
      loginUseCase.execute!.mockResolvedValue({ accessToken: 't' });
      const dto = {
        login: 'a@b.c',
        password: 'x',
        loginType: 'email' as const,
      };

      await controller.login(dto, {} as Request);

      expect(loginUseCase.execute).toHaveBeenCalledWith(dto, 'unknown');
    });
  });

  describe('firstAccess', () => {
    it('extrai o Bearer do header e repassa ao use-case junto com o user', async () => {
      const request = {
        headers: { authorization: 'Bearer token-do-usuario' },
      } as Request;

      await controller.firstAccess(
        { newPassword: 'nova-senha' },
        user,
        request,
      );

      expect(changeFirstPasswordUseCase.execute).toHaveBeenCalledWith(
        'nova-senha',
        user,
        'token-do-usuario',
      );
    });

    it('lança UnauthorizedException quando não há Bearer (defesa em profundidade)', async () => {
      const request = { headers: {} } as Request;

      await expect(
        controller.firstAccess({ newPassword: 'nova-senha' }, user, request),
      ).rejects.toThrow(UnauthorizedException);
    });
  });

  describe('me', () => {
    it('devolve o usuário autenticado', () => {
      expect(controller.me(user)).toBe(user);
    });
  });
});
