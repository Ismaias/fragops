import { Injectable } from '@nestjs/common';
import { IRankingQueryService, MatchRanking } from '../application/contracts/i-ranking-query.service';

@Injectable()
export class RankingQueryService implements IRankingQueryService {
  async getRankingByMatchId(_matchId: string): Promise<MatchRanking | null> {
    return null;
  }
}
