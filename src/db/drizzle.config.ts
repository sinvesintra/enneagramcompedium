import { defineConfig } from 'drizzle-kit';

const connectionString = (
  process.env.DATABASE_URL ??
  process.env.POSTGRES_URL_NON_POOLING ??
  process.env.POSTGRES_URL ??
  ''
).trim();
const sqlSsl = (process.env.SQL_SSL ?? '').trim().toLowerCase();
const sslOption =
  sqlSsl === 'false' || sqlSsl === '0' || sqlSsl === 'disable'
    ? false
    : sqlSsl === 'true' || sqlSsl === '1' || sqlSsl === 'require' || sqlSsl === 'no-verify'
      ? ({ rejectUnauthorized: false } as const)
      : false;

const hasDiscreteSql = Boolean(
  (process.env.SQL_HOST ?? '').trim() &&
    (process.env.SQL_DB_NAME ?? '').trim() &&
    ((process.env.SQL_ADMIN_USER ?? '').trim() || (process.env.SQL_USER ?? '').trim()) &&
    ((process.env.SQL_ADMIN_PASSWORD ?? '').trim() || (process.env.SQL_PASSWORD ?? '').trim()),
);

export default defineConfig({
  schema: './src/db/schema.ts',
  out: './drizzle',
  dialect: 'postgresql',
  schemaFilter: ['public'],
  dbCredentials: hasDiscreteSql
    ? {
        host: process.env.SQL_HOST!,
        database: process.env.SQL_DB_NAME!,
        user: process.env.SQL_ADMIN_USER || process.env.SQL_USER,
        password: process.env.SQL_ADMIN_PASSWORD || process.env.SQL_PASSWORD,
        ssl: sslOption,
      }
    : {
        url: connectionString,
      },
});
