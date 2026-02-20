import { Module } from '@nestjs/common';
import { MatchRepositoryModule } from '@/modules/matches/match-repository.module';
import { RankingQueryService } from '@/modules/ranking/infra/ranking-query.service';
import { SERVICE_TOKENS } from '@/shared/kernel/tokens/service-tokens';

@Module({
  imports: [MatchRepositoryModule],
  providers: [{ provide: SERVICE_TOKENS.RANKING_QUERY_SERVICE, useClass: RankingQueryService }],
  exports: [SERVICE_TOKENS.RANKING_QUERY_SERVICE],
})
export class RankingModule {}
