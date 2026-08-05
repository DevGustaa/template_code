/**
 * Shape do `request.user` depois do JwtStrategy — espelha o payload que o
 * Nexus assina, não o que o Nexus chama internamente (`username` aqui pode
 * ser e-mail ou CPF, então não é chamado de `email`).
 */
export interface AuthenticatedUser {
  userId: string;
  username: string;
  name: string;
  appId: string;
  isManager: boolean;
  isDev: boolean;
}
