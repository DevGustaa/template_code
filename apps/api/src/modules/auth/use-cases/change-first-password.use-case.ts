import { Inject, Injectable } from '@nestjs/common';
import { AuditLogService } from '../../audit-log/services/audit-log.service';
import { AuditAction, AuditEntityType } from '../../audit-log/audit-actions';
import {
  IDENTITY_PROVIDER,
  type IdentityProviderPort,
} from '../ports/identity-provider.port';
import type { AuthenticatedUser } from '../infra/authenticated-user.type';
import { looksLikeEmail } from '../looks-like-email';

@Injectable()
export class ChangeFirstPasswordUseCase {
  constructor(
    @Inject(IDENTITY_PROVIDER)
    private readonly identityProvider: IdentityProviderPort,
    private readonly auditLogService: AuditLogService,
  ) {}

  async execute(
    newPassword: string,
    user: AuthenticatedUser,
    accessToken: string,
  ): Promise<void> {
    await this.identityProvider.changeFirstPassword(newPassword, accessToken);

    await this.auditLogService.register({
      action: AuditAction.PASSWORD_CHANGED,
      entityType: AuditEntityType.USER,
      entityId: user.userId,
      entityLabel: user.name,
      actorId: user.userId,
      actorName: user.name,
      actorEmail: looksLikeEmail(user.username) ? user.username : null,
    });
  }
}
