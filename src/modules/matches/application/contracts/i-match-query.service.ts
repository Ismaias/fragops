export interface MatchSummary {
  matchId: string;
  players: number;
  startedAt: string;
  endedAt: string;
}

export interface IMatchQueryService {
  listMatches(page: number, limit: number): Promise<MatchSummary[]>;
}
