# template_code

Ponto de partida para apps-folha da organização. Antes de mexer, leia o
`README.md` na raiz — ele cobre arquitetura, setup e por que certas coisas
são do jeito que são. Este arquivo é só convenção de código.

## Arquitetura em uma frase

`apps/web` (React) nunca fala com o Nexus — só com `apps/api` (NestJS), que
é o BFF: injeta `APP_ID` e a service key do Nexus em toda chamada, e é o
único lugar que conhece a existência do Nexus (via
`modules/auth/ports/identity-provider.port.ts` + o adaptador em
`infra/nexus/`).

## Convenções do backend (apps/api)

- **`@Public()` é a exceção, não a regra.** `JwtAuthGuard` é global. Rota
  nova sem guard = 401 por padrão. Só adicione `@Public()` se tiver certeza
  — hoje só existem dois casos legítimos (`GET /health`, `POST
  /auth/login`).
- **`ApiAccessLevel`/`RequireManager`/`RequireDev`/`Public` sempre aplicam
  guard + doc do Swagger juntos**, no mesmo decorator. Nunca documente o
  nível de acesso "à mão" com `@ApiOperation` solto — isso é exatamente o
  tipo de coisa que diverge do guard real sem ninguém notar.
- **Toda ação de auditoria passa por `AuditLogService.register()`**, nunca
  um `INSERT` direto. `actorName`/`actorEmail`/`entityLabel` são
  desnormalizados no momento da escrita, a partir do `AuthenticatedUser`
  (JWT) — não invente um jeito de resolver isso depois, não existe tabela
  de usuários local para consultar.
- **`action`/`entity_type` são `varchar(64)`, não enum do Postgres.**
  Adicionar uma ação nova é editar `audit-actions.ts`, nunca uma migration.
- **Erros do Nexus passam por `nexus-error.mapper.ts`, nunca são
  repassados crus.** A mensagem do Nexus pode virar oráculo de enumeração
  (ele distingue "senha errada" de "app inativo" de "sem acesso"); tudo
  isso colapsa numa mensagem genérica no `IdentityProviderPort`. Se você
  adicionar uma chamada nova ao Nexus, passe o erro por `mapNexusError()`
  também.
- **DTOs de entrada sempre com `class-validator`** — o `ValidationPipe`
  global (`whitelist + forbidNonWhitelisted + transform`) torna os
  decorators reais, não decoração. Um campo sem decorator é rejeitado
  silenciosamente pelo `whitelist`, então: decore tudo que deve chegar no
  handler.
- **Use-cases dependem de `IdentityProviderPort`, nunca do adaptador do
  Nexus diretamente.** Isso é o que torna o adaptador substituível e os
  use-cases testáveis sem HTTP real.
- **`@nestjs/axios` (`HttpService`), não `fetch` nativo**, para qualquer
  chamada de saída — é o que permite mockar com
  `{ provide: HttpService, useValue: { post: jest.fn() } }` em teste, sem
  estado global.

## Convenções do frontend (apps/web)

- **`AuditAction`/`AuditEntityType` são `as const`, nunca `enum`
  TypeScript** — `tsconfig.app.json` usa `erasableSyntaxOnly`, que proíbe
  enums. Espelhe exatamente os valores de `audit-actions.ts` do backend.
- **`ChangePasswordModal` vive em `AppLayout`, não numa página.** Isso
  garante que nenhuma rota privada nova escapa do bloqueio de primeiro
  acesso sem querer.
- **`lib/api.ts` nunca manda `x-service-key`.** Se você sentir vontade de
  adicionar esse header no browser, pare — a chave é do BFF, não do
  cliente.
- Rotas privadas ficam atrás de `ProtectedRoute` (autenticação) e, quando
  fizer sentido, `ManagerRoute` (autorização) — a autorização de verdade
  sempre mora no backend; o guard de rota é só UX.

## Testes

- Funções puras (mapeadores, `paginate`, `sanitize-audit-value`) primeiro —
  são as mais baratas e de maior densidade de branch.
- Guards/strategies são instanciados com `new`, sem `TestingModule` —
  ver `manager.guard.spec.ts`/`jwt.strategy.spec.ts` como referência.
- Services/controllers usam `Test.createTestingModule` +
  `getRepositoryToken`.
- O adaptador do Nexus mocka `HttpService` com `of()`/`throwError()` do
  `rxjs` — nunca bata numa rede de verdade em teste unitário.
- Gate: 70% em branches/functions/lines/statements (`pnpm --filter api
  test:cov`). `main.ts`, `*.module.ts`, `*.entity.ts`, `*.dto.ts` e
  `database/**` são excluídos do denominador — não tente testá-los para
  "ajudar" a métrica, eles existem por outro motivo (ver `package.json`).

## Commits

Conventional Commits, em português nas mensagens, obrigatório (husky +
commitlint bloqueiam o resto). `pnpm install` já configura os hooks.
