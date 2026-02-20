import { Module } from '@nestjs/common';
import { MatchesController } from '@/modules/matches/api/matches.controller';
import { MatchQueryService } from '@/modules/matches/infra/match-query.service';
import { MatchRepositoryModule } from '@/modules/matches/match-repository.module';
import { RankingModule } from '@/modules/ranking/ranking.module';
import { SERVICE_TOKENS } from '@/shared/kernel/tokens/service-tokens';

@Module({
  imports: [MatchRepositoryModule, RankingModule],
  controllers: [MatchesController],
  providers: [{ provide: SERVICE_TOKENS.MATCH_QUERY_SERVICE, useClass: MatchQueryService }],
  exports: [SERVICE_TOKENS.MATCH_QUERY_SERVICE],
})
export class MatchesModule {}
