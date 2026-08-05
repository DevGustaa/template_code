import { Client } from 'pg';
import { config } from 'dotenv';

config(); // carrega o .env

async function createDatabase() {
  const { DB_HOST, DB_PORT, DB_USERNAME, DB_PASSWORD, DB_DATABASE } =
    process.env;

  if (!DB_HOST || !DB_PORT || !DB_USERNAME || !DB_PASSWORD || !DB_DATABASE) {
    console.error(
      'Erro: variáveis DB_HOST, DB_PORT, DB_USERNAME, DB_PASSWORD e DB_DATABASE precisam estar definidas no .env',
    );
    process.exit(1);
  }

  // Conecta no banco padrão "postgres" (que sempre existe) para poder criar o banco alvo
  const client = new Client({
    host: DB_HOST,
    port: Number(DB_PORT),
    user: DB_USERNAME,
    password: DB_PASSWORD,
    database: 'postgres',
  });

  try {
    await client.connect();

    const result = await client.query(
      `SELECT 1 FROM pg_database WHERE datname = $1`,
      [DB_DATABASE],
    );

    if (result.rowCount && result.rowCount > 0) {
      console.log(`✔ Database "${DB_DATABASE}" já existe. Nada a fazer.`);
      return;
    }

    // Nome do banco não pode ser parametrizado em DDL, então validamos manualmente
    const safeDbName = DB_DATABASE.replace(/[^a-zA-Z0-9_]/g, '');
    if (safeDbName !== DB_DATABASE) {
      throw new Error(
        `Nome de banco inválido: "${DB_DATABASE}". Use apenas letras, números e underscore.`,
      );
    }

    await client.query(`CREATE DATABASE "${safeDbName}"`);
    console.log(`✔ Database "${DB_DATABASE}" criado com sucesso.`);
  } catch (error) {
    console.error('Erro ao criar o database:', error);
    process.exit(1);
  } finally {
    await client.end();
  }
}

void createDatabase();
