import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { envValidationSchema } from './shared/config/env.schema';
import { getTypeOrmConfig } from './shared/config/database.config';
import { IdentityAccessModule } from './modules/identity-access/identity-access.module';
import { LogIngestionModule } from './modules/log-ingestion/log-ingestion.module';
import { MatchesModule } from './modules/matches/matches.module';
import { RankingModule } from './modules/ranking/ranking.module';
import { AwardsModule } from './modules/awards/awards.module';
import { TeamsModule } from './modules/teams/teams.module';
import { AuditModule } from './modules/audit/audit.module';

const isTest = process.env.NODE_ENV === 'test';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: [`.env.${process.env.NODE_ENV ?? 'dev'}`, '.env'],
      validationSchema: envValidationSchema,
    }),
    ...(isTest
      ? []
      : [
          TypeOrmModule.forRootAsync({
            inject: [ConfigService],
            useFactory: (config: ConfigService) => getTypeOrmConfig(config),
          }),
        ]),
    IdentityAccessModule,
    LogIngestionModule,
    MatchesModule,
    RankingModule,
    AwardsModule,
    TeamsModule,
    AuditModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
