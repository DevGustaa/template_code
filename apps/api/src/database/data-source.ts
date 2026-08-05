import { DataSource } from 'typeorm';
import { config } from 'dotenv';

config(); // carrega o .env manualmente, já que a CLI do TypeORM roda fora do contexto do Nest

export const AppDataSource = new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  username: process.env.DB_USERNAME,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_DATABASE,
  entities: [__dirname + '/../**/*.entity{.ts,.js}'],
  migrations: [__dirname + '/migrations/*{.ts,.js}'],
  synchronize: false, // NUNCA true em produção — migrations controlam o schema
  logging: process.env.NODE_ENV === 'development',
  // Sem migrationsTransactionMode: 'each' — isso só existe no Nexus para
  // contornar ALTER TYPE ... ADD VALUE em colunas enum do Postgres. Este
  // app usa varchar para action/entity_type (ver audit-log), então cada
  // migration continua atômica.
});
