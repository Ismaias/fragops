import { Injectable } from '@nestjs/common';
import { IMatchQueryService, MatchSummary } from '../application/contracts/i-match-query.service';

@Injectable()
export class MatchQueryService implements IMatchQueryService {
  async listMatches(_page: number, _limit: number): Promise<MatchSummary[]> {
    return [];
  }
}
