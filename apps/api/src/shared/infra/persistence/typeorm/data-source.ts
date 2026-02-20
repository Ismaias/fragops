import 'reflect-metadata';
import { config as dotenvConfig } from 'dotenv';
import { join } from 'path';
import { DataSource } from 'typeorm';

dotenvConfig({ path: `.env.${process.env.NODE_ENV ?? 'dev'}` });
dotenvConfig();

export default new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST ?? 'localhost',
  port: Number(process.env.DB_PORT ?? 5432),
  username: process.env.DB_USER ?? 'postgres',
  password: process.env.DB_PASSWORD ?? 'postgres',
  database: process.env.DB_NAME ?? 'fragops',
  entities: [
    join(process.cwd(), 'apps/api/src/**/*.entity.ts'),
    join(process.cwd(), 'apps/api/src/**/*.orm-entity.ts'),
  ],
  migrations: [join(process.cwd(), 'apps/api/src/shared/infra/persistence/typeorm/migrations/*.ts')],
  synchronize: false,
  ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
});
