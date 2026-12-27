import { defineConfig } from 'drizzle-kit';
import { loadDbEnv } from './src/config/env';
import { sslOption } from './src/db/client';

// drizzle-kit runs outside the app, from a development machine or CI (npm run db:*).
const db = loadDbEnv(process.env);

export default defineConfig({
  dialect: 'postgresql',
  schema: './src/db/schema.ts',
  out: './drizzle',
  dbCredentials: {
    host: db.host,
    port: db.port,
    database: db.name,
    user: db.user,
    password: db.password,
    ssl: sslOption(db),
  },
});
