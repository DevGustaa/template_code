import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import {
  InjectThrottlerOptions,
  InjectThrottlerStorage,
  ThrottlerGuard,
} from '@nestjs/throttler';
import type {
  ThrottlerModuleOptions,
  ThrottlerStorage,
} from '@nestjs/throttler';
import type { Request } from 'express';

const BEARER_PREFIX = 'Bearer ';

/**
 * Diferente do Nexus, este app é a própria borda (a SPA fala só com ele) —
 * não existe tráfego de service key para diferenciar aqui (ver B3). Um
 * Bearer válido identifica o usuário; sem ele, cai no IP real do browser.
 */
@Injectable()
export class UserThrottlerGuard extends ThrottlerGuard {
  constructor(
    @InjectThrottlerOptions() options: ThrottlerModuleOptions,
    @InjectThrottlerStorage() storageService: ThrottlerStorage,
    reflector: Reflector,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {
    super(options, storageService, reflector);
  }

  protected shouldSkip(): Promise<boolean> {
    return Promise.resolve(
      this.configService.get<boolean>('THROTTLE_ENABLED') === false,
    );
  }

  protected async getTracker(req: Request): Promise<string> {
    const authHeader = req.headers['authorization'];

    if (
      typeof authHeader === 'string' &&
      authHeader.startsWith(BEARER_PREFIX)
    ) {
      const token = authHeader.slice(BEARER_PREFIX.length);
      try {
        const payload = await this.jwtService.verifyAsync<{ sub: string }>(
          token,
        );
        return `user:${payload.sub}`;
      } catch {
        // token ausente/expirado/inválido — cai para o IP abaixo
      }
    }

    return `ip:${req.ip}`;
  }
}
