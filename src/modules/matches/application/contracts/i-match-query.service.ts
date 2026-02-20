import { MatchStatus } from '@/modules/matches/domain/types/match-snapshot';

export interface MatchFilters {
  matchId?: string;
  status?: MatchStatus;
}

export interface MatchSummary {
  matchId: string;
  players: number;
  startedAt: string;
  endedAt: string;
  status: MatchStatus;
}

export interface IMatchQueryService {
  listMatches(page: number, limit: number, filters?: MatchFilters): Promise<MatchSummary[]>;
  countMatches(filters?: MatchFilters): Promise<number>;
  getMatchById(matchId: string): Promise<MatchSummary | null>;
}
