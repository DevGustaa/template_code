import { Inject, Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { AuditLogService } from '../../audit-log/services/audit-log.service';
import { AuditAction, AuditEntityType } from '../../audit-log/audit-actions';
import {
  IDENTITY_PROVIDER,
  type AuthenticateInput,
  type AuthenticatedSession,
  type IdentityProviderPort,
} from '../ports/identity-provider.port';
import { looksLikeEmail } from '../looks-like-email';

interface DecodedNexusToken {
  sub: string;
}

@Injectable()
export class LoginUseCase {
  constructor(
    @Inject(IDENTITY_PROVIDER)
    private readonly identityProvider: IdentityProviderPort,
    private readonly auditLogService: AuditLogService,
    private readonly jwtService: JwtService,
  ) {}

  async execute(
    input: AuthenticateInput,
    clientIp: string,
  ): Promise<AuthenticatedSession> {
    const session = await this.identityProvider.authenticate(input, clientIp);

    // Chegar aqui já garante sucesso — login falho lança antes (a mensagem
    // já foi mapeada e logada em warn/error pelo adapter) e nunca gera
    // audit row, para não virar vetor de amplificação de escrita não
    // autenticada.
    const userId = this.jwtService.decode<DecodedNexusToken>(
      session.accessToken,
    )?.sub;

    await this.auditLogService.register({
      action: AuditAction.LOGIN_SUCCEEDED,
      entityType: AuditEntityType.USER,
      entityId: userId ?? 'unknown',
      entityLabel: session.user.name,
      actorId: userId ?? null,
      actorName: session.user.name,
      actorEmail: looksLikeEmail(session.user.username)
        ? session.user.username
        : null,
      ipAddress: clientIp,
    });

    return session;
  }
}
