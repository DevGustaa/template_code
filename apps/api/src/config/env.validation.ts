import * as Joi from 'joi';

export const envValidationSchema = Joi.object({
  NODE_ENV: Joi.string()
    .valid('development', 'production', 'test')
    .default('development'),
  PORT: Joi.number().default(3001),
  FRONT_URL: Joi.string().uri().required(),
  LOG_LEVEL: Joi.string()
    .valid('fatal', 'error', 'warn', 'info', 'debug', 'trace')
    .default('info'),
  SWAGGER_ENABLED: Joi.boolean().default(true),

  // TRUST_PROXY=true só deve ser usado se a API estiver atrás de um proxy
  // confiável (nginx/load balancer). Sem um proxy na frente, ligar isso
  // permite forjar o IP via X-Forwarded-For e burlar o rate limit.
  TRUST_PROXY: Joi.boolean().default(false),

  // Identidade deste app perante o Nexus — usada tanto para chamar
  // /auth/login e /user/first-access quanto para validar payload.appId nos
  // tokens recebidos (JwtStrategy).
  APP_ID: Joi.string().guid().required(),
  APP_NAME: Joi.string().required(),

  DB_HOST: Joi.string().required(),
  DB_PORT: Joi.number().default(5432),
  DB_USERNAME: Joi.string().required(),
  DB_PASSWORD: Joi.string().required(),
  DB_DATABASE: Joi.string().required(),

  // Precisa ser EXATAMENTE o segredo configurado no Nexus — min(32), mais
  // rígido que o min(16) do Nexus (este é o valor que deveria ter sido usado
  // desde o início). Sem JWT_EXPIRES_IN: este app nunca emite token, só
  // verifica os que o Nexus assina.
  JWT_SECRET: Joi.string().min(32).required(),

  NEXUS_URL: Joi.string().uri().required(),
  NEXUS_SERVICE_KEY: Joi.string().min(32).required(),
  NEXUS_TIMEOUT_MS: Joi.number().default(5000),

  THROTTLE_ENABLED: Joi.boolean().default(true),
  THROTTLE_BURST_TTL: Joi.number().default(1000),
  THROTTLE_BURST_LIMIT: Joi.number().default(20),
  THROTTLE_TTL: Joi.number().default(60000),
  THROTTLE_LIMIT: Joi.number().default(300),
});
