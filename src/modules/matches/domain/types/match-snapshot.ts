export type MatchStatus = 'valid' | 'invalid';

export interface MatchPlayerSnapshot {
  nickname: string;
  frags: number;
  deaths: number;
  score: number;
}

export interface MatchRankingPlayerSnapshot {
  nickname: string;
  frags: number;
  deaths: number;
  score: number;
  position: number;
}

export interface MatchSnapshot {
  matchId: string;
  startedAt: string;
  endedAt: string;
  status: MatchStatus;
  invalidReason?: string;
  players: MatchPlayerSnapshot[];
}
