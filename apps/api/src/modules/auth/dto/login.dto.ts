import { IsIn, IsNotEmpty, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import type { LoginType } from '../ports/identity-provider.port';

const LOGIN_TYPES: LoginType[] = ['email', 'coren', 'crm', 'cpf'];

export class LoginDto {
  @ApiProperty({
    description:
      'Login do usuário (e-mail, CPF, COREN ou CRM, conforme loginType)',
  })
  @IsString()
  @IsNotEmpty()
  login!: string;

  @ApiProperty({ description: 'Senha do usuário' })
  @IsString()
  @IsNotEmpty()
  password!: string;

  // Sem appId aqui — nunca vem do corpo da requisição. O adaptador injeta o
  // APP_ID do próprio config; deixar o cliente escolher o appId permitiria
  // um token forjado para outro app (ver teste do nexus-identity.adapter).
  @ApiProperty({ description: 'Tipo de login utilizado', enum: LOGIN_TYPES })
  @IsString()
  @IsIn(LOGIN_TYPES)
  loginType!: LoginType;
}
