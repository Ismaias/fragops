export interface MatchRankingPlayer {
  nickname: string;
  frags: number;
  deaths: number;
  score: number;
  position: number;
}

export interface MatchRanking {
  matchId: string;
  players: MatchRankingPlayer[];
}

export interface IRankingQueryService {
  getRankingByMatchId(matchId: string): Promise<MatchRanking | null>;
}
