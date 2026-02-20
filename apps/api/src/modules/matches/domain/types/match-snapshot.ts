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

export interface MatchKillEventSnapshot {
  occurredAt: string;
  killerNickname: string | null;
  victimNickname: string;
  weapon: string | null;
  cause: string | null;
  isWorldKill: boolean;
  isFriendlyFire: boolean;
}

export interface MatchSnapshot {
  matchId: string;
  startedAt: string;
  endedAt: string;
  status: MatchStatus;
  invalidReason?: string;
  players: MatchPlayerSnapshot[];
}

export interface MatchRehydrateInput {
  matchId: string;
  startedAt: Date;
  endedAt: Date;
  status: MatchStatus;
  invalidReason?: string;
  players: MatchPlayerSnapshot[];
  killEvents?: MatchKillEventSnapshot[];
}
