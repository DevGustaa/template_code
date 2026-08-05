import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { of, throwError } from 'rxjs';
import { NexusIdentityAdapter } from './nexus-identity.adapter';

describe('NexusIdentityAdapter', () => {
  let adapter: NexusIdentityAdapter;
  let http: Partial<Record<keyof HttpService, jest.Mock>>;

  beforeEach(() => {
    http = { post: jest.fn() };

    const configService: Partial<Record<keyof ConfigService, jest.Mock>> = {
      getOrThrow: jest.fn((key: string) =>
        key === 'APP_ID' ? 'app-uuid' : 'sk-test',
      ),
    };

    adapter = new NexusIdentityAdapter(
      http as unknown as HttpService,
      configService as unknown as ConfigService,
    );
  });

  describe('authenticate', () => {
    it('envia o APP_ID do config, nunca um vindo do cliente', async () => {
      http.post!.mockReturnValue(
        of({
          data: {
            accessToken: 't',
            user: { username: 'a@b.c', name: 'Fulano', firstAccess: false },
            app: { name: 'template_code' },
            isManager: true,
          },
        }),
      );

      await adapter.authenticate(
        {
          login: 'a@b.c',
          password: 'x',
          appId: 'app-do-atacante',
        } as never,
        '9.9.9.9',
      );

      expect(http.post).toHaveBeenCalledWith(
        '/auth/login',
        expect.objectContaining({ appId: 'app-uuid' }),
        expect.objectContaining({
          // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment -- jest.fn() sem generics deixa os args de toHaveBeenCalledWith como `any`
          headers: expect.objectContaining({ 'x-service-key': 'sk-test' }),
        }),
      );
    });

    it('repassa o IP do cliente via X-Forwarded-For (B3)', async () => {
      http.post!.mockReturnValue(
        of({
          data: {
            accessToken: 't',
            user: { username: 'a@b.c', name: 'Fulano', firstAccess: false },
            app: { name: 'template_code' },
            isManager: false,
          },
        }),
      );

      await adapter.authenticate(
        { login: 'a@b.c', password: 'x', loginType: 'email' },
        '203.0.113.9',
      );

      expect(http.post).toHaveBeenCalledWith(
        '/auth/login',
        expect.anything(),
        expect.objectContaining({
          // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment -- jest.fn() sem generics deixa os args de toHaveBeenCalledWith como `any`
          headers: expect.objectContaining({
            'x-forwarded-for': '203.0.113.9',
          }),
        }),
      );
    });

    it('devolve accessToken/user/isManager a partir da resposta do Nexus', async () => {
      http.post!.mockReturnValue(
        of({
          data: {
            accessToken: 'token-123',
            user: { username: 'a@b.c', name: 'Fulano', firstAccess: true },
            app: { name: 'template_code' },
            isManager: true,
          },
        }),
      );

      const session = await adapter.authenticate(
        { login: 'a@b.c', password: 'x', loginType: 'email' },
        '1.2.3.4',
      );

      expect(session).toEqual({
        accessToken: 'token-123',
        user: { username: 'a@b.c', name: 'Fulano', firstAccess: true },
        isManager: true,
      });
    });

    it('mapeia o erro do Nexus e lança a exceção mapeada', async () => {
      http.post!.mockReturnValue(
        throwError(() => ({
          isAxiosError: true,
          response: {
            status: 403,
            data: { message: 'senha errada' },
            headers: {},
          },
        })),
      );

      await expect(
        adapter.authenticate(
          { login: 'a@b.c', password: 'x', loginType: 'email' },
          '1.2.3.4',
        ),
      ).rejects.toMatchObject({ status: 401 });
    });
  });

  describe('changeFirstPassword', () => {
    it('repassa o Bearer do usuário e a service key do app', async () => {
      http.post!.mockReturnValue(of({ data: {} }));

      await adapter.changeFirstPassword(
        'nova-senha-123',
        'access-token-do-usuario',
      );

      expect(http.post).toHaveBeenCalledWith(
        '/user/first-access',
        { newPassword: 'nova-senha-123' },
        {
          headers: {
            Authorization: 'Bearer access-token-do-usuario',
            'x-service-key': 'sk-test',
          },
        },
      );
    });

    it('mapeia o erro do Nexus quando a troca falha', async () => {
      http.post!.mockReturnValue(
        throwError(() => ({ isAxiosError: true, response: undefined })),
      );

      await expect(
        adapter.changeFirstPassword('nova-senha-123', 'token'),
      ).rejects.toMatchObject({ status: 503 });
    });
  });
});
