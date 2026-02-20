import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MatchesController } from '@/modules/matches/api/matches.controller';
import {
  KillEventOrmEntity,
  MatchOrmEntity,
  MatchPlayerOrmEntity,
  PlayerOrmEntity,
} from '@/modules/matches/infra/persistence/typeorm/entities';
import { MatchQueryService } from '@/modules/matches/infra/match-query.service';
import { MatchRepositoryModule } from '@/modules/matches/match-repository.module';
import { RankingModule } from '@/modules/ranking/ranking.module';
import { SERVICE_TOKENS } from '@/shared/kernel/tokens/service-tokens';

const isTest = process.env.NODE_ENV === 'test';

@Module({
  imports: [
    ...(isTest
      ? []
      : [TypeOrmModule.forFeature([MatchOrmEntity, PlayerOrmEntity, MatchPlayerOrmEntity, KillEventOrmEntity])]),
    MatchRepositoryModule,
    RankingModule,
  ],
  controllers: [MatchesController],
  providers: [{ provide: SERVICE_TOKENS.MATCH_QUERY_SERVICE, useClass: MatchQueryService }],
  exports: [SERVICE_TOKENS.MATCH_QUERY_SERVICE],
})
export class MatchesModule {}
