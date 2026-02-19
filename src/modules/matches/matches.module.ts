import { Module } from '@nestjs/common';
import { SERVICE_TOKENS } from '../../shared/kernel/tokens/service-tokens';
import { MatchQueryService } from './infra/match-query.service';

@Module({
  providers: [{ provide: SERVICE_TOKENS.MATCH_QUERY_SERVICE, useClass: MatchQueryService }],
  exports: [SERVICE_TOKENS.MATCH_QUERY_SERVICE],
})
export class MatchesModule {}
