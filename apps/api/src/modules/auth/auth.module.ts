import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { HttpModule } from '@nestjs/axios';
import { AuditLogModule } from '../audit-log/audit-log.module';
import { AuthController } from './controller/auth.controller';
import { LoginUseCase } from './use-cases/login.use-case';
import { ChangeFirstPasswordUseCase } from './use-cases/change-first-password.use-case';
import { IDENTITY_PROVIDER } from './ports/identity-provider.port';
import { NexusIdentityAdapter } from './infra/nexus/nexus-identity.adapter';
import { JwtStrategy } from './infra/jwt.strategy';
import { JwtAuthGuard } from './infra/jwt-auth.guard';
import { UserThrottlerGuard } from './infra/user-throttler.guard';

@Module({
  imports: [
    PassportModule,
    AuditLogModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.getOrThrow<string>('JWT_SECRET'),
        // Sem signOptions/expiresIn — este app nunca assina token, só
        // verifica os que o Nexus emite.
      }),
    }),
    HttpModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        baseURL: config.getOrThrow<string>('NEXUS_URL'),
        timeout: config.get<number>('NEXUS_TIMEOUT_MS'),
        // Sem retry: login carrega credencial, e repetir automaticamente
        // queimaria o orçamento de throttle do Nexus por conta própria.
      }),
    }),
  ],
  controllers: [AuthController],
  providers: [
    LoginUseCase,
    ChangeFirstPasswordUseCase,
    { provide: IDENTITY_PROVIDER, useClass: NexusIdentityAdapter },
    JwtStrategy,
    // Ordem importa: UserThrottlerGuard primeiro (barra flood antes de
    // verificar JWT), JwtAuthGuard depois.
    { provide: APP_GUARD, useClass: UserThrottlerGuard },
    { provide: APP_GUARD, useClass: JwtAuthGuard },
  ],
})
export class AuthModule {}
