import {
  HttpClient,
  HttpErrorResponse,
  HttpParams,
} from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, catchError, throwError } from 'rxjs';
import {
  ApiError,
  LogImportHistoryItem,
  LogImportResult,
  MatchRankingResponse,
  MatchesListResponse,
  MatchesQuery,
} from '@shared/contracts';

const API_BASE_URL = '/api/v1';

@Injectable({ providedIn: 'root' })
export class FragOpsApiService {
  constructor(private readonly http: HttpClient) {}

  uploadLog(file: File): Observable<LogImportResult> {
    const formData = new FormData();
    formData.append('file', file, file.name);

    return this.http
      .post<LogImportResult>(`${API_BASE_URL}/logs/import`, formData)
      .pipe(
        catchError((error: unknown) =>
          throwError(() => normalizeApiError(error)),
        ),
      );
  }

  listImportHistory(limit = 5): Observable<LogImportHistoryItem[]> {
    const params = new HttpParams().set('limit', String(limit));

    return this.http
      .get<LogImportHistoryItem[]>(`${API_BASE_URL}/logs/imports/history`, {
        params,
      })
      .pipe(
        catchError((error: unknown) =>
          throwError(() => normalizeApiError(error)),
        ),
      );
  }

  listMatches(query: MatchesQuery): Observable<MatchesListResponse> {
    let params = new HttpParams()
      .set('page', String(query.page))
      .set('limit', String(query.limit));

    if (query.matchId) {
      params = params.set('matchId', query.matchId);
    }

    if (query.status) {
      params = params.set('status', query.status);
    }

    return this.http
      .get<MatchesListResponse>(`${API_BASE_URL}/matches`, { params })
      .pipe(
        catchError((error: unknown) =>
          throwError(() => normalizeApiError(error)),
        ),
      );
  }

  getMatchRanking(matchId: string): Observable<MatchRankingResponse> {
    return this.http
      .get<MatchRankingResponse>(`${API_BASE_URL}/matches/${matchId}/ranking`)
      .pipe(
        catchError((error: unknown) =>
          throwError(() => normalizeApiError(error)),
        ),
      );
  }
}

export function normalizeApiError(error: unknown): ApiError {
  if (error instanceof HttpErrorResponse) {
    const fallback = error.message || 'Erro ao processar requisição.';
    const message = extractMessage(error.error, fallback);

    return {
      status: error.status,
      message,
    };
  }

  return {
    status: 0,
    message: 'Erro inesperado na comunicação com a API.',
  };
}

function extractMessage(payload: unknown, fallback: string): string {
  if (!payload) {
    return fallback;
  }

  if (typeof payload === 'string') {
    return payload;
  }

  if (typeof payload === 'object' && payload !== null && 'message' in payload) {
    const message = (payload as { message?: unknown }).message;

    if (Array.isArray(message)) {
      return message.map(String).join(', ');
    }

    if (typeof message === 'string') {
      return message;
    }
  }

  return fallback;
}
