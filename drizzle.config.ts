import type { Config } from 'drizzle-kit';
import * as dotenv from 'dotenv';

dotenv.config();

export default {
  schema: './src/modules/iam/infrastructure/database/schema.ts',
  out: './src/modules/iam/infrastructure/database/migrations',
  dialect: 'postgresql',
  dbCredentials: {
    url: process.env.DATABASE_URL || 'postgresql://postgres:password@localhost:5432/api_starter',
  },
  verbose: true,
  strict: true,
} satisfies Config;
