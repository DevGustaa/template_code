export const IDENTITY_PROVIDER = Symbol('IDENTITY_PROVIDER');

export type LoginType = 'email' | 'coren' | 'crm' | 'cpf';

export interface AuthenticateInput {
  login: string;
  password: string;
  loginType?: LoginType;
}

export interface AuthenticatedSession {
  accessToken: string;
  user: {
    username: string;
    name: string;
    firstAccess: boolean;
  };
  isManager: boolean;
}

/**
 * Os use-cases dependem só disto, nunca do Nexus diretamente — trocar o
 * provedor de identidade é escrever outro adaptador, não tocar em use-case.
 */
export interface IdentityProviderPort {
  authenticate(
    input: AuthenticateInput,
    clientIp: string,
  ): Promise<AuthenticatedSession>;

  /**
   * Repassa o Bearer do próprio usuário: o Nexus identifica quem troca a
   * senha pelo token, não pelo corpo (ver B1 — POST /user/first-access do
   * Nexus autentica por JWT, não por um id no payload).
   */
  changeFirstPassword(newPassword: string, accessToken: string): Promise<void>;
}
