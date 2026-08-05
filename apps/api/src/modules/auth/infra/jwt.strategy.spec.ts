import { UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtStrategy } from './jwt.strategy';

describe('JwtStrategy', () => {
  const APP_ID = 'app-uuid';

  const buildStrategy = () => {
    const configService: Partial<Record<keyof ConfigService, jest.Mock>> = {
      getOrThrow: jest.fn((key: string) =>
        key === 'JWT_SECRET' ? 'segredo-compartilhado' : APP_ID,
      ),
    };

    return new JwtStrategy(configService as unknown as ConfigService);
  };

  it('mapeia o payload para AuthenticatedUser quando appId bate', () => {
    const strategy = buildStrategy();

    const user = strategy.validate({
      sub: 'user-1',
      username: 'fulano@hgf.com',
      name: 'Fulano',
      appId: APP_ID,
      isManager: true,
      dev: false,
    });

    expect(user).toEqual({
      userId: 'user-1',
      username: 'fulano@hgf.com',
      name: 'Fulano',
      appId: APP_ID,
      isManager: true,
      isDev: false,
    });
  });

  it('usa username como fallback de name quando ausente', () => {
    const strategy = buildStrategy();

    const user = strategy.validate({
      sub: 'user-1',
      username: 'fulano@hgf.com',
      appId: APP_ID,
      isManager: false,
      dev: false,
    });

    expect(user.name).toBe('fulano@hgf.com');
  });

  it('lança UnauthorizedException quando o token é de outro app', () => {
    const strategy = buildStrategy();

    expect(() =>
      strategy.validate({
        sub: 'user-1',
        username: 'fulano@hgf.com',
        appId: 'outro-app-uuid',
        isManager: false,
        dev: false,
      }),
    ).toThrow(UnauthorizedException);
  });
});
