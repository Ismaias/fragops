import { Global, Module } from '@nestjs/common';
import { InMemoryMatchRepository } from '@/modules/matches/infra/repositories/in-memory-match.repository';
import { SERVICE_TOKENS } from '@/shared/kernel/tokens/service-tokens';

@Global()
@Module({
  providers: [
    InMemoryMatchRepository,
    {
      provide: SERVICE_TOKENS.MATCH_REPOSITORY,
      useExisting: InMemoryMatchRepository,
    },
  ],
  exports: [SERVICE_TOKENS.MATCH_REPOSITORY],
})
export class MatchRepositoryModule {}
