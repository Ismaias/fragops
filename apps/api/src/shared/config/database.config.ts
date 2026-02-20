import { ConfigService } from '@nestjs/config';
import { TypeOrmModuleOptions } from '@nestjs/typeorm';
import { join } from 'path';

export const getTypeOrmConfig = (config: ConfigService): TypeOrmModuleOptions => {
  const sslEnabled = config.get<boolean>('DB_SSL');

  return {
    type: 'postgres',
    host: config.getOrThrow<string>('DB_HOST'),
    port: Number(config.getOrThrow<string>('DB_PORT')),
    username: config.getOrThrow<string>('DB_USER'),
    password: config.getOrThrow<string>('DB_PASSWORD'),
    database: config.getOrThrow<string>('DB_NAME'),
    autoLoadEntities: true,
    synchronize: false,
    migrationsRun: false,
    migrations: [join(process.cwd(), 'dist/apps/api/shared/infra/persistence/typeorm/migrations/*.js')],
    ssl: sslEnabled ? { rejectUnauthorized: false } : false,
  };
};
