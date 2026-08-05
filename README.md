# template_code

Ponto de partida para apps-folha da organização: autentica contra o
[Nexus](https://github.com/HGF-Projects/Nexus) (o servidor de identidade
central), com tela de log de auditoria, gate de cobertura de teste, hooks de
commit e Swagger — sem repetir as falhas conhecidas do Nexus (ver
[Falhas do Nexus deliberadamente não copiadas](#falhas-do-nexus-deliberadamente-não-copiadas)).

Monorepo pnpm: `apps/api` (NestJS, o BFF) e `apps/web` (React + Vite, a SPA).
O browser nunca fala com o Nexus diretamente — só com `apps/api`, que injeta
a service key e o `APP_ID` deste app em toda chamada.

```
browser ──POST /auth/login──► apps/api  ──POST /auth/login──► NEXUS
          { login, password,   (injeta APP_ID +      { ..., appId }
            loginType }         x-service-key)
                                                  ◄── { accessToken, user, isManager }
browser ◄── accessToken ────────┘

requests seguintes: Authorization: Bearer <token do Nexus>
  → JwtStrategy de apps/api verifica com JWT_SECRET compartilhado
  → rejeita se payload.appId !== APP_ID
```

## Setup

Pré-requisitos: Node 20+, pnpm, Postgres, uma conta com acesso ao GitHub
Packages da organização (para o design system).

```bash
# 1. Autenticação com o GitHub Packages (uma vez, no seu shell)
export NODE_AUTH_TOKEN=ghp_...   # PAT com escopo read:packages

# 2. Instalar
pnpm install

# 3. Configurar os envs (preencha os valores — ver seção abaixo)
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env

# 4. Banco
pnpm --filter api create:db
pnpm --filter api migration:run

# 5. Rodar tudo
pnpm dev
```

`apps/api` sobe em `:3001` (Swagger em `/docs`), `apps/web` em `:5173`.

**Antes de rodar pela primeira vez**, alguém com acesso ao Nexus precisa:
registrar este app lá (obtendo `APP_ID`), gerar uma service key para ele
(`NEXUS_SERVICE_KEY`) e confirmar que `JWT_SECRET` é *exatamente* o mesmo
configurado no Nexus — sem isso nenhum token emitido por ele é aceito aqui.

## Variáveis de ambiente

Ver `apps/api/.env.example` e `apps/web/.env.example` para a lista completa
com comentários. Os pontos que mais gente erra:

- `JWT_SECRET` precisa ser **idêntico** ao do Nexus (min. 32 caracteres) —
  ele quem assina, este app só verifica.
- `APP_ID` é o uuid deste app *no Nexus*, não um id inventado localmente.
- `apps/web/.env.example` só tem `VITE_API_URL` (a API deste app) e
  `VITE_APP_NAME` — nunca a URL do Nexus, e nunca uma service key (ela
  nunca chega ao browser).

## Como adicionar uma ação de auditoria

O catálogo de ações vive num arquivo só, sem migration:

```ts
// apps/api/src/modules/audit-log/audit-actions.ts
export const AuditAction = {
  LOGIN_SUCCEEDED: 'login_succeeded',
  PASSWORD_CHANGED: 'password_changed',
  MINHA_ACAO_NOVA: 'minha_acao_nova', // 👈 adicione aqui
} as const;
```

`action`/`entity_type` são `varchar(64)` no banco, não enum do Postgres —
de propósito (ver comentário na entidade). Depois de adicionar a ação:

1. Chame `AuditLogService.register({ action: AuditAction.MINHA_ACAO_NOVA, entityType, entityId, actorId, actorName, actorEmail, ... })`
   de dentro do seu use-case, passando os dados do ator a partir do
   `AuthenticatedUser` (JWT) — este app não tem tabela de usuários própria
   para resolver isso depois, então grave `actorName`/`actorEmail` no
   momento da ação, não um id para buscar mais tarde.
2. Se o front precisa filtrar/exibir essa ação, replique a entrada em
   `apps/web/src/services/audit-log/audit-log.interface.ts` — mesmo
   `as const`, não enum TypeScript (o `tsconfig.app.json` usa
   `erasableSyntaxOnly`, que proíbe enums).
3. Nenhuma migration é necessária.

## Por que `@Public()` é perigoso (e por que existe assim mesmo)

O modelo de segurança deste app é invertido em relação ao Nexus: lá, toda
rota nasce **aberta** e você a protege explicitamente com `@UseGuards`;
esquecer o guard é um endpoint aberto e silencioso — foi assim que nasceu o
`POST /email/send` desprotegido registrado no `dev.md` do Nexus.

Aqui, `JwtAuthGuard` é global (`APP_GUARD`) e `@Public()` é a **exceção**
explícita que abre uma rota. Esquecer `@Public()` numa rota que devia ser
pública é 401 barulhento, descoberto no primeiro clique em produção — chato,
mas seguro. Esquecer de *remover* `@Public()` de uma rota sensível é o erro
oposto e ainda existe: **`@Public()` é perigoso pela mesma razão que
qualquer bypass de guard é perigoso** — ele não tem proteção própria contra
uso indevido, só a convenção de que existem exatamente dois lugares onde
faz sentido: `GET /health` e `POST /auth/login`. Se você for adicionar um
terceiro, pare e pergunte por quê.

`ApiAccessLevel`/`Public`/`RequireManager` sempre aplicam o guard **e** a
documentação do Swagger juntos, no mesmo decorator — para não poderem
divergir silenciosamente.

## Limitação do segredo compartilhado

`JWT_SECRET` é compartilhado (HS256) entre o Nexus e todo app-folha,
incluindo este. Isso significa:

- **Qualquer app-folha com o segredo pode forjar um token para outro app**,
  se souber o `appId` alvo — a única barreira é o segredo em si não
  vazar. Trate `JWT_SECRET` como TLS private key, não como uma senha comum.
- Rotacionar o segredo exige coordenar Nexus + todos os apps-folha ao mesmo
  tempo (não há período de graça com dois segredos válidos).
- `JwtStrategy` usa `secretOrKeyProvider` (não `secretOrKey`) desde o dia
  1 exatamente para isso: migrar para RS256/JWKS no futuro — onde cada app
  só precisa da chave *pública* do Nexus, e forjar um token para outro app
  deixa de ser possível mesmo com acesso a este app — é trocar essa função,
  não reescrever a strategy.

## Falhas do Nexus deliberadamente não copiadas

`ValidationPipe` registrado (no Nexus, os decorators do `class-validator`
são decoração inerte) · `helmet` e `nestjs-pino` de fato importados (no
Nexus estão no `package.json` e nunca são usados) · nome de porta
consistente entre `main.ts` e o schema Joi (`PORT`, não um `BACK_PORT` que
diverge) · `package.json` raiz só com tooling, sem deps de runtime
poluindo o workspace · `.npmrc` sem PAT em texto puro · `@Public()` por
exceção em vez de guard por memória · doc de acesso amarrada ao guard que a
aplica (`ApiAccessLevel`) · índice em `created_at` na tabela de audit log ·
nenhum endpoint sem guard/`@Public()` por esquecimento.

## Estrutura

```
apps/api/src/
  config/env.validation.ts   Joi — falha rápido se faltar env var
  database/                  data-source.ts, create-db.ts, migrations/
  common/                    filtro de exceção, paginação, decorators
  health/                    GET /health (@Public)
  modules/auth/              o BFF — ver ports/identity-provider.port.ts
  modules/audit-log/         GET /log (@RequireManager)

apps/web/src/
  lib/                       axios client, sessão em localStorage, erros
  contexts/ hooks/            AuthContext + useAuth
  routes/                    ProtectedRoute, ManagerRoute
  layouts/                   AuthLayout, AppLayout (ChangePasswordModal aqui)
  pages/ services/           login, log de auditoria
```

## Testes

```bash
pnpm --filter api test:cov   # gate: 70% em branches/functions/lines/statements
pnpm --filter api test:e2e   # só GET /health, não precisa de Postgres
```

## Design system

Este projeto depende de `@hgf-projects/hgf-design-system` via GitHub
Packages (não `link:` local — isso quebraria `pnpm install` em qualquer
outra máquina). Configure `NODE_AUTH_TOKEN` com um PAT que tenha
`read:packages` antes de instalar (ver `.npmrc`).

## Commits

Hooks do husky bloqueiam commits fora do padrão
[Conventional Commits](https://www.conventionalcommits.org/) e rodam lint
nos arquivos staged. `pnpm install` já configura os hooks (`prepare`).
