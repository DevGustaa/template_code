import { ApiProperty } from '@nestjs/swagger';

export class LoginResponseUserDto {
  @ApiProperty()
  username!: string;

  @ApiProperty()
  name!: string;

  @ApiProperty({
    description:
      'true bloqueia a SPA no ChangePasswordModal até a troca de senha',
  })
  firstAccess!: boolean;
}

export class LoginResponseDto {
  @ApiProperty()
  accessToken!: string;

  @ApiProperty({ type: LoginResponseUserDto })
  user!: LoginResponseUserDto;

  @ApiProperty()
  isManager!: boolean;
}
