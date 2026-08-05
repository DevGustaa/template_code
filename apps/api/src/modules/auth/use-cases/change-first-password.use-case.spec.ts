import { ChangeFirstPasswordUseCase } from './change-first-password.use-case';
import { AuditLogService } from '../../audit-log/services/audit-log.service';
import { AuditAction, AuditEntityType } from '../../audit-log/audit-actions';
import type { IdentityProviderPort } from '../ports/identity-provider.port';
import type { AuthenticatedUser } from '../infra/authenticated-user.type';

describe('ChangeFirstPasswordUseCase', () => {
  let useCase: ChangeFirstPasswordUseCase;
  let identityProvider: Partial<Record<keyof IdentityProviderPort, jest.Mock>>;
  let auditLogService: Partial<Record<keyof AuditLogService, jest.Mock>>;

  const user: AuthenticatedUser = {
    userId: 'user-1',
    username: 'fulano@hgf.com',
    name: 'Fulano',
    appId: 'app-uuid',
    isManager: false,
    isDev: false,
  };

  beforeEach(() => {
    identityProvider = { changeFirstPassword: jest.fn() };
    auditLogService = { register: jest.fn() };

    useCase = new ChangeFirstPasswordUseCase(
      identityProvider as unknown as IdentityProviderPort,
      auditLogService as unknown as AuditLogService,
    );
  });

  it('repassa a nova senha e o token ao provedor, depois registra PASSWORD_CHANGED', async () => {
    identityProvider.changeFirstPassword!.mockResolvedValue(undefined);

    await useCase.execute('nova-senha-123', user, 'access-token');

    expect(identityProvider.changeFirstPassword).toHaveBeenCalledWith(
      'nova-senha-123',
      'access-token',
    );
    expect(auditLogService.register).toHaveBeenCalledWith({
      action: AuditAction.PASSWORD_CHANGED,
      entityType: AuditEntityType.USER,
      entityId: 'user-1',
      entityLabel: 'Fulano',
      actorId: 'user-1',
      actorName: 'Fulano',
      actorEmail: 'fulano@hgf.com',
    });
  });

  it('não registra audit log quando o provedor lança', async () => {
    identityProvider.changeFirstPassword!.mockRejectedValue(new Error('boom'));

    await expect(
      useCase.execute('nova-senha-123', user, 'access-token'),
    ).rejects.toThrow('boom');

    expect(auditLogService.register).not.toHaveBeenCalled();
  });
});
