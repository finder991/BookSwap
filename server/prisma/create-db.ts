import 'dotenv/config';
import { Client } from 'pg';

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) throw new Error('Не вказано DATABASE_URL');

const target = new URL(databaseUrl);
const databaseName = decodeURIComponent(target.pathname.slice(1));
if (!/^[a-zA-Z0-9_]+$/.test(databaseName)) {
  throw new Error('DATABASE_URL містить неприпустиму назву бази даних');
}

const adminUrl = new URL(target);
adminUrl.pathname = '/postgres';
adminUrl.search = '';

const client = new Client({ connectionString: adminUrl.toString() });

async function main(): Promise<void> {
  try {
    await client.connect();
    const existing = await client.query('SELECT 1 FROM pg_database WHERE datname = $1', [databaseName]);

    if (existing.rowCount === 0) {
      await client.query(`CREATE DATABASE "${databaseName}"`);
      console.info(`Базу даних «${databaseName}» створено.`);
    } else {
      console.info(`База даних «${databaseName}» уже існує.`);
    }
  } finally {
    await client.end();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
