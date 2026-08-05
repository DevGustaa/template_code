import { IsNotEmpty, IsString, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class FirstAccessDto {
  // minLength=8 — mesmo valor do ChangePasswordModal do design system e do
  // UpdateFirstPasswordDto do Nexus (ver B1/ajustes recomendados da Fase 0).
  @ApiProperty({ description: 'Nova senha do usuário', minLength: 8 })
  @IsString()
  @IsNotEmpty()
  @MinLength(8)
  newPassword!: string;
}
