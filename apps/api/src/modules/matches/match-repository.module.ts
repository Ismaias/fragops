import { Global, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import {
  KillEventOrmEntity,
  MatchOrmEntity,
  MatchPlayerOrmEntity,
  PlayerOrmEntity,
} from '@/modules/matches/infra/persistence/typeorm/entities';
import { InMemoryMatchRepository } from '@/modules/matches/infra/repositories/in-memory-match.repository';
import { TypeOrmMatchRepository } from '@/modules/matches/infra/repositories/typeorm-match.repository';
import { SERVICE_TOKENS } from '@/shared/kernel/tokens/service-tokens';

const isTest = process.env.NODE_ENV === 'test';

@Global()
@Module({
  imports: [
    ...(isTest
      ? []
      : [TypeOrmModule.forFeature([MatchOrmEntity, PlayerOrmEntity, MatchPlayerOrmEntity, KillEventOrmEntity])]),
  ],
  providers: isTest
    ? [
        InMemoryMatchRepository,
        {
          provide: SERVICE_TOKENS.MATCH_REPOSITORY,
          useExisting: InMemoryMatchRepository,
        },
      ]
    : [
        TypeOrmMatchRepository,
        {
          provide: SERVICE_TOKENS.MATCH_REPOSITORY,
          useExisting: TypeOrmMatchRepository,
        },
      ],
  exports: [SERVICE_TOKENS.MATCH_REPOSITORY],
})
export class MatchRepositoryModule {}
