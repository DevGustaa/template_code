import { envValidationSchema } from './env.validation';

interface ValidatedEnv {
  NODE_ENV: string;
  PORT: number;
  LOG_LEVEL: string;
  SWAGGER_ENABLED: boolean;
  TRUST_PROXY: boolean;
  DB_PORT: number;
  NEXUS_TIMEOUT_MS: number;
  THROTTLE_ENABLED: boolean;
  THROTTLE_BURST_TTL: number;
  THROTTLE_BURST_LIMIT: number;
  THROTTLE_TTL: number;
  THROTTLE_LIMIT: number;
}

const VALID_ENV = {
  FRONT_URL: 'http://localhost:5173',
  APP_ID: '11111111-1111-1111-1111-111111111111',
  APP_NAME: 'template_code',
  DB_HOST: 'localhost',
  DB_USERNAME: 'postgres',
  DB_PASSWORD: 'postgres',
  DB_DATABASE: 'template_code',
  JWT_SECRET: 'a'.repeat(32),
  NEXUS_URL: 'http://localhost:3000',
  NEXUS_SERVICE_KEY: 'b'.repeat(32),
};

describe('envValidationSchema', () => {
  it('aceita um env válido e aplica os defaults', () => {
    const { error, value } = envValidationSchema.validate(VALID_ENV, {
      abortEarly: false,
    }) as { error: unknown; value: ValidatedEnv };

    expect(error).toBeUndefined();
    expect(value.NODE_ENV).toBe('development');
    expect(value.PORT).toBe(3001);
    expect(value.LOG_LEVEL).toBe('info');
    expect(value.SWAGGER_ENABLED).toBe(true);
    expect(value.TRUST_PROXY).toBe(false);
    expect(value.DB_PORT).toBe(5432);
    expect(value.NEXUS_TIMEOUT_MS).toBe(5000);
    expect(value.THROTTLE_ENABLED).toBe(true);
    expect(value.THROTTLE_BURST_TTL).toBe(1000);
    expect(value.THROTTLE_BURST_LIMIT).toBe(20);
    expect(value.THROTTLE_TTL).toBe(60000);
    expect(value.THROTTLE_LIMIT).toBe(300);
  });

  it('rejeita quando faltam variáveis obrigatórias, listando todas de uma vez', () => {
    const { error } = envValidationSchema.validate({}, { abortEarly: false });

    expect(error).toBeDefined();
    const message = error!.message;
    expect(message).toContain('FRONT_URL');
    expect(message).toContain('APP_ID');
    expect(message).toContain('APP_NAME');
    expect(message).toContain('DB_HOST');
    expect(message).toContain('JWT_SECRET');
    expect(message).toContain('NEXUS_URL');
    expect(message).toContain('NEXUS_SERVICE_KEY');
  });

  it('rejeita APP_ID que não é um guid', () => {
    const { error } = envValidationSchema.validate({
      ...VALID_ENV,
      APP_ID: 'not-a-uuid',
    });

    expect(error?.message).toContain('APP_ID');
  });

  it('rejeita JWT_SECRET menor que 32 caracteres', () => {
    const { error } = envValidationSchema.validate({
      ...VALID_ENV,
      JWT_SECRET: 'curto',
    });

    expect(error?.message).toContain('JWT_SECRET');
  });

  it('rejeita NEXUS_SERVICE_KEY menor que 32 caracteres', () => {
    const { error } = envValidationSchema.validate({
      ...VALID_ENV,
      NEXUS_SERVICE_KEY: 'curto',
    });

    expect(error?.message).toContain('NEXUS_SERVICE_KEY');
  });

  it('rejeita NODE_ENV fora do enum permitido', () => {
    const { error } = envValidationSchema.validate({
      ...VALID_ENV,
      NODE_ENV: 'staging',
    });

    expect(error?.message).toContain('NODE_ENV');
  });

  it('rejeita FRONT_URL/NEXUS_URL que não são URIs', () => {
    const { error } = envValidationSchema.validate({
      ...VALID_ENV,
      FRONT_URL: 'não é uma url',
    });

    expect(error?.message).toContain('FRONT_URL');
  });
});
