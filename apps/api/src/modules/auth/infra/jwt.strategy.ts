import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ConfigService } from '@nestjs/config';
import {
  ExtractJwt,
  Strategy,
  type StrategyOptionsWithoutRequest,
} from 'passport-jwt';
import type { AuthenticatedUser } from './authenticated-user.type';

interface NexusJwtPayload {
  sub: string;
  username: string;
  name?: string;
  appId: string;
  isManager: boolean;
  dev: boolean;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  private readonly appId: string;

  constructor(configService: ConfigService) {
    const jwtSecret = configService.getOrThrow<string>('JWT_SECRET');

    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      // secretOrKeyProvider (não secretOrKey) desde o dia 1 — migrar para
      // RS256/JWKS no futuro é trocar só esta função, sem tocar no resto.
      secretOrKeyProvider: (_request, _rawJwt, done) => done(null, jwtSecret),
    } satisfies StrategyOptionsWithoutRequest);

    this.appId = configService.getOrThrow<string>('APP_ID');
  }

  validate(payload: NexusJwtPayload): AuthenticatedUser {
    // Com segredo compartilhado, esta é a única coisa que impede um token
    // emitido para outro app de valer aqui.
    if (payload.appId !== this.appId) {
      throw new UnauthorizedException(
        'Token emitido para outra aplicação não é válido aqui.',
      );
    }

    return {
      userId: payload.sub,
      username: payload.username,
      // Enquanto o Nexus não incluía `name` no payload (antes deste app
      // existir), o fallback era o username — hoje o Nexus sempre manda.
      name: payload.name ?? payload.username,
      appId: payload.appId,
      isManager: payload.isManager,
      isDev: payload.dev,
    };
  }
}
