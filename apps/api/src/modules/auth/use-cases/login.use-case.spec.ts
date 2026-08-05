import { JwtService } from '@nestjs/jwt';
import { LoginUseCase } from './login.use-case';
import { AuditLogService } from '../../audit-log/services/audit-log.service';
import { AuditAction, AuditEntityType } from '../../audit-log/audit-actions';
import type { IdentityProviderPort } from '../ports/identity-provider.port';

describe('LoginUseCase', () => {
  let useCase: LoginUseCase;
  let identityProvider: Partial<Record<keyof IdentityProviderPort, jest.Mock>>;
  let auditLogService: Partial<Record<keyof AuditLogService, jest.Mock>>;
  let jwtService: Partial<Record<keyof JwtService, jest.Mock>>;

  beforeEach(() => {
    identityProvider = { authenticate: jest.fn() };
    auditLogService = { register: jest.fn() };
    jwtService = { decode: jest.fn() };

    useCase = new LoginUseCase(
      identityProvider as unknown as IdentityProviderPort,
      auditLogService as unknown as AuditLogService,
      jwtService as unknown as JwtService,
    );
  });

  it('registra LOGIN_SUCCEEDED com actor desnormalizado a partir da sessão e do token', async () => {
    identityProvider.authenticate!.mockResolvedValue({
      accessToken: 'token-123',
      user: { username: 'fulano@hgf.com', name: 'Fulano', firstAccess: false },
      isManager: true,
    });
    jwtService.decode!.mockReturnValue({ sub: 'user-1' });

    const session = await useCase.execute(
      { login: 'fulano@hgf.com', password: 'x', loginType: 'email' },
      '1.2.3.4',
    );

    expect(session.accessToken).toBe('token-123');
    expect(auditLogService.register).toHaveBeenCalledWith({
      action: AuditAction.LOGIN_SUCCEEDED,
      entityType: AuditEntityType.USER,
      entityId: 'user-1',
      entityLabel: 'Fulano',
      actorId: 'user-1',
      actorName: 'Fulano',
      actorEmail: 'fulano@hgf.com',
      ipAddress: '1.2.3.4',
    });
  });

  it('não grava actorEmail quando o username é um CPF, não um e-mail', async () => {
    identityProvider.authenticate!.mockResolvedValue({
      accessToken: 'token-123',
      user: { username: '11144477735', name: 'Fulano', firstAccess: false },
      isManager: false,
    });
    jwtService.decode!.mockReturnValue({ sub: 'user-1' });

    await useCase.execute(
      { login: '11144477735', password: 'x', loginType: 'cpf' },
      '1.2.3.4',
    );

    expect(auditLogService.register).toHaveBeenCalledWith(
      expect.objectContaining({ actorEmail: null }),
    );
  });

  it('não grava audit log quando authenticate lança (login falho não gera row)', async () => {
    identityProvider.authenticate!.mockRejectedValue(new Error('401'));

    await expect(
      useCase.execute(
        { login: 'x', password: 'y', loginType: 'email' },
        '1.2.3.4',
      ),
    ).rejects.toThrow('401');

    expect(auditLogService.register).not.toHaveBeenCalled();
  });
});
