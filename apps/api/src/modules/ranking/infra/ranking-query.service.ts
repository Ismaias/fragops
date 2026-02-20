import { Inject, Injectable } from '@nestjs/common';
import {
  IRankingQueryService,
  MatchRanking,
} from '@/modules/ranking/application/contracts/i-ranking-query.service';
import type { IMatchRepository } from '@/modules/matches/domain/ports/i-match.repository';
import { SERVICE_TOKENS } from '@/shared/kernel/tokens/service-tokens';

@Injectable()
export class RankingQueryService implements IRankingQueryService {
  constructor(
    @Inject(SERVICE_TOKENS.MATCH_REPOSITORY)
    private readonly matchRepository: IMatchRepository,
  ) {}

  async getRankingByMatchId(matchId: string): Promise<MatchRanking | null> {
    const match = await this.matchRepository.findById(matchId);

    if (!match) {
      return null;
    }

    return {
      matchId,
      players: match.toRankingPlayers(),
    };
  }
}
