import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  UnauthorizedException,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiOkResponse } from '@nestjs/swagger';
import type { Request } from 'express';
import { LoginUseCase } from '../use-cases/login.use-case';
import { ChangeFirstPasswordUseCase } from '../use-cases/change-first-password.use-case';
import { LoginDto } from '../dto/login.dto';
import { FirstAccessDto } from '../dto/first-access.dto';
import { LoginResponseDto } from '../dto/login-response.dto';
import { Public } from '../infra/public.decorator';
import { CurrentUser } from '../infra/current-user.decorator';
import {
  ApiAccess,
  ApiAccessLevel,
} from '../../../common/decorators/api-access-level.decorator';
import { ThrottleAuth } from '../../../common/decorators/throttle-presets.decorator';
import type { AuthenticatedUser } from '../infra/authenticated-user.type';

const BEARER_PREFIX = 'Bearer ';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly loginUseCase: LoginUseCase,
    private readonly changeFirstPasswordUseCase: ChangeFirstPasswordUseCase,
  ) {}

  @ApiOperation({
    summary: 'Autenticar contra o Nexus e obter um token',
    description:
      'BFF: injeta o APP_ID e a service key deste app, nunca recebidos do ' +
      'cliente. Senha errada e demais recusas do Nexus colapsam em 401 ' +
      'genérico — ver nexus-error.mapper para o motivo.',
  })
  @ApiOkResponse({ type: LoginResponseDto })
  @Public()
  @ThrottleAuth()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(
    @Body() dto: LoginDto,
    @Req() request: Request,
  ): Promise<LoginResponseDto> {
    return this.loginUseCase.execute(dto, request.ip ?? 'unknown');
  }

  @ApiOperation({
    summary: 'Alterar a senha no primeiro acesso',
    description:
      'Rota autenticada, não pública — o próprio Bearer do usuário é ' +
      'repassado ao Nexus para provar identidade (ver B1).',
  })
  @ApiAccessLevel(ApiAccess.AUTHENTICATED)
  @Post('first-access')
  @HttpCode(HttpStatus.OK)
  async firstAccess(
    @Body() dto: FirstAccessDto,
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: Request,
  ): Promise<void> {
    await this.changeFirstPasswordUseCase.execute(
      dto.newPassword,
      user,
      this.extractBearer(request),
    );
  }

  @ApiOperation({ summary: 'Dados do usuário autenticado' })
  @ApiAccessLevel(ApiAccess.AUTHENTICATED)
  @Get('me')
  @HttpCode(HttpStatus.OK)
  me(@CurrentUser() user: AuthenticatedUser): AuthenticatedUser {
    return user;
  }

  private extractBearer(request: Request): string {
    const header = request.headers.authorization;

    if (!header?.startsWith(BEARER_PREFIX)) {
      // Inalcançável em produção — o JwtAuthGuard global já exige um Bearer
      // válido antes de chegar aqui. Defesa em profundidade, não fluxo.
      throw new UnauthorizedException();
    }

    return header.slice(BEARER_PREFIX.length);
  }
}
