import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { UserThrottlerGuard } from './user-throttler.guard';

describe('UserThrottlerGuard', () => {
  let guard: UserThrottlerGuard;
  let jwtService: Partial<Record<keyof JwtService, jest.Mock>>;
  let configService: Partial<Record<keyof ConfigService, jest.Mock>>;

  beforeEach(() => {
    jwtService = { verifyAsync: jest.fn() };
    configService = { get: jest.fn() };

    guard = new UserThrottlerGuard(
      { throttlers: [{ name: 'burst', ttl: 1000, limit: 20 }] },
      { increment: jest.fn() },
      new Reflector(),
      jwtService as unknown as JwtService,
      configService as unknown as ConfigService,
    );
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('deve estar definido', () => {
    expect(guard).toBeDefined();
  });

  describe('getTracker', () => {
    const getTracker = (req: Record<string, unknown>) =>
      (
        guard as unknown as {
          getTracker: (req: Record<string, unknown>) => Promise<string>;
        }
      ).getTracker(req);

    it('retorna user:<sub> quando o Bearer token é válido', async () => {
      jwtService.verifyAsync!.mockResolvedValue({ sub: 'user-123' });

      const tracker = await getTracker({
        headers: { authorization: 'Bearer valid-token' },
        ip: '1.2.3.4',
      });

      expect(jwtService.verifyAsync).toHaveBeenCalledWith('valid-token');
      expect(tracker).toBe('user:user-123');
    });

    it('cai para ip:<ip> quando o header Authorization está ausente', async () => {
      const tracker = await getTracker({ headers: {}, ip: '1.2.3.4' });

      expect(jwtService.verifyAsync).not.toHaveBeenCalled();
      expect(tracker).toBe('ip:1.2.3.4');
    });

    it('cai para ip:<ip> quando o token está expirado/inválido', async () => {
      jwtService.verifyAsync!.mockRejectedValue(new Error('jwt expired'));

      const tracker = await getTracker({
        headers: { authorization: 'Bearer expired-token' },
        ip: '1.2.3.4',
      });

      expect(tracker).toBe('ip:1.2.3.4');
    });
  });

  describe('shouldSkip', () => {
    const shouldSkip = () =>
      (guard as unknown as { shouldSkip: () => Promise<boolean> }).shouldSkip();

    it('retorna true quando THROTTLE_ENABLED é false', async () => {
      configService.get!.mockReturnValue(false);
      await expect(shouldSkip()).resolves.toBe(true);
    });

    it('retorna false quando THROTTLE_ENABLED é true', async () => {
      configService.get!.mockReturnValue(true);
      await expect(shouldSkip()).resolves.toBe(false);
    });
  });
});
