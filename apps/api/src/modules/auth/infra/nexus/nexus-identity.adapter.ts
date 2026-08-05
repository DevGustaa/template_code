import { Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';
import type {
  AuthenticateInput,
  AuthenticatedSession,
  IdentityProviderPort,
} from '../../ports/identity-provider.port';
import { mapNexusError } from './nexus-error.mapper';

interface NexusLoginResponse {
  accessToken: string;
  user: { username: string; name: string; firstAccess: boolean };
  app: { name: string };
  isManager: boolean;
}

/**
 * Único ponto do template que conhece o Nexus. Os use-cases dependem de
 * IdentityProviderPort, nunca desta classe — trocar de provedor de
 * identidade é escrever outro adaptador.
 */
@Injectable()
export class NexusIdentityAdapter implements IdentityProviderPort {
  private readonly logger = new Logger(NexusIdentityAdapter.name);
  private readonly appId: string;
  private readonly serviceKey: string;

  constructor(
    private readonly httpService: HttpService,
    configService: ConfigService,
  ) {
    // getOrThrow no construtor — falha no boot, não em runtime numa
    // request. O appId nunca vem do corpo da requisição (ver LoginDto):
    // é sempre o deste app, lido do config.
    this.appId = configService.getOrThrow<string>('APP_ID');
    this.serviceKey = configService.getOrThrow<string>('NEXUS_SERVICE_KEY');
  }

  async authenticate(
    input: AuthenticateInput,
    clientIp: string,
  ): Promise<AuthenticatedSession> {
    try {
      const response = await firstValueFrom(
        this.httpService.post<NexusLoginResponse>(
          '/auth/login',
          {
            login: input.login,
            password: input.password,
            appId: this.appId,
            loginType: input.loginType,
          },
          {
            headers: {
              'x-service-key': this.serviceKey,
              // B3: sem isso o Nexus vê todo login vindo do IP do BFF, não
              // do browser, e colapsa o orçamento de rate limit de toda a
              // base de usuários do app num único tracker.
              'x-forwarded-for': clientIp,
            },
          },
        ),
      );

      return {
        accessToken: response.data.accessToken,
        user: response.data.user,
        isManager: response.data.isManager,
      };
    } catch (error) {
      throw this.handle(error);
    }
  }

  async changeFirstPassword(
    newPassword: string,
    accessToken: string,
  ): Promise<void> {
    try {
      // Repassa o Bearer do próprio usuário — o Nexus identifica quem troca
      // a senha pelo token, não por um id no corpo (ver B1).
      await firstValueFrom(
        this.httpService.post(
          '/user/first-access',
          { newPassword },
          {
            headers: {
              Authorization: `Bearer ${accessToken}`,
              'x-service-key': this.serviceKey,
            },
          },
        ),
      );
    } catch (error) {
      throw this.handle(error);
    }
  }

  private handle(error: unknown): Error {
    const mapped = mapNexusError(error);
    this.logger[mapped.level](mapped.detail);
    return mapped.exception;
  }
}
