import { Module } from '@nestjs/common';
import { SERVICE_TOKENS } from '../../shared/kernel/tokens/service-tokens';
import { RankingQueryService } from './infra/ranking-query.service';

@Module({
  providers: [{ provide: SERVICE_TOKENS.RANKING_QUERY_SERVICE, useClass: RankingQueryService }],
  exports: [SERVICE_TOKENS.RANKING_QUERY_SERVICE],
})
export class RankingModule {}
