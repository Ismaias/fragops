import { Inject, Injectable } from '@nestjs/common';
import {
  IMatchQueryService,
  MatchFilters,
  MatchSummary,
} from '@/modules/matches/application/contracts/i-match-query.service';
import { MatchSnapshot } from '@/modules/matches/domain/types/match-snapshot';
import type { IMatchRepository } from '@/modules/matches/domain/ports/i-match.repository';
import { SERVICE_TOKENS } from '@/shared/kernel/tokens/service-tokens';

@Injectable()
export class MatchQueryService implements IMatchQueryService {
  constructor(
    @Inject(SERVICE_TOKENS.MATCH_REPOSITORY)
    private readonly matchRepository: IMatchRepository,
  ) {}

  async listMatches(page: number, limit: number, filters?: MatchFilters): Promise<MatchSummary[]> {
    const safePage = normalizePage(page);
    const safeLimit = normalizeLimit(limit);

    const snapshots = (await this.matchRepository.findAll()).map((match) => match.toSnapshot());
    const filtered = filterMatches(snapshots, filters);
    const start = (safePage - 1) * safeLimit;

    return filtered.slice(start, start + safeLimit).map(toSummary);
  }

  async countMatches(filters?: MatchFilters): Promise<number> {
    const snapshots = (await this.matchRepository.findAll()).map((match) => match.toSnapshot());
    return filterMatches(snapshots, filters).length;
  }

  async getMatchById(matchId: string): Promise<MatchSummary | null> {
    const match = await this.matchRepository.findById(matchId);
    return match ? toSummary(match.toSnapshot()) : null;
  }
}

function filterMatches(matches: MatchSnapshot[], filters?: MatchFilters): MatchSnapshot[] {
  const effectiveStatus = filters?.status ?? 'valid';

  return matches
    .filter((match) => {
      if (filters?.matchId && match.matchId !== filters.matchId) {
        return false;
      }

      if (match.status !== effectiveStatus) {
        return false;
      }

      return true;
    })
    .sort((left, right) => {
      if (left.startedAt === right.startedAt) {
        return left.matchId.localeCompare(right.matchId);
      }

      return left.startedAt.localeCompare(right.startedAt);
    });
}

function toSummary(match: MatchSnapshot): MatchSummary {
  return {
    matchId: match.matchId,
    players: match.players.length,
    startedAt: match.startedAt,
    endedAt: match.endedAt,
    status: match.status,
  };
}

function normalizePage(value: number): number {
  if (!Number.isFinite(value) || value < 1) {
    return 1;
  }

  return Math.floor(value);
}

function normalizeLimit(value: number): number {
  if (!Number.isFinite(value) || value < 1) {
    return 20;
  }

  return Math.floor(value);
}
