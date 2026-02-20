export type MatchStatus = 'valid' | 'invalid';

export type LogImportStatus = 'processed' | 'skipped' | 'failed';

export interface LogImportResult {
  importId: string;
  status: LogImportStatus;
  matchesProcessed: number;
  matchesInvalid?: number;
}

export type LogImportHistoryStatus = LogImportStatus;

export interface LogImportHistoryItem {
  id: string;
  fileName: string;
  status: LogImportHistoryStatus;
  requestedAt: string;
}

export interface MatchSummary {
  matchId: string;
  players: number;
  startedAt: string;
  endedAt: string;
  status: MatchStatus;
}

export interface MatchesListResponse {
  items: MatchSummary[];
  page: number;
  limit: number;
  total: number;
}

export interface MatchRankingPlayer {
  nickname: string;
  frags: number;
  deaths: number;
  score: number;
  position: number;
}

export interface MatchRankingResponse {
  matchId: string;
  players: MatchRankingPlayer[];
}

export interface MatchesQuery {
  matchId?: string;
  status?: MatchStatus;
  page: number;
  limit: number;
}

export interface ApiError {
  status: number;
  message: string;
}
