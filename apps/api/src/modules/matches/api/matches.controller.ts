import {
  Controller,
  Get,
  Inject,
  NotFoundException,
  Param,
  Query,
  UnprocessableEntityException,
} from '@nestjs/common';
import type {
  IMatchQueryService,
  MatchFilters,
} from '@/modules/matches/application/contracts/i-match-query.service';
import { MatchesQueryDto } from '@/modules/matches/api/matches-query.dto';
import type { IRankingQueryService } from '@/modules/ranking/application/contracts/i-ranking-query.service';
import { ERROR_MESSAGES } from '@/shared/exceptions/error-messages';
import { SERVICE_TOKENS } from '@/shared/kernel/tokens/service-tokens';

@Controller('matches')
export class MatchesController {
  constructor(
    @Inject(SERVICE_TOKENS.MATCH_QUERY_SERVICE)
    private readonly matchQueryService: IMatchQueryService,
    @Inject(SERVICE_TOKENS.RANKING_QUERY_SERVICE)
    private readonly rankingQueryService: IRankingQueryService,
  ) {}

  @Get()
  async listMatches(@Query() query: MatchesQueryDto): Promise<{
    items: Awaited<ReturnType<IMatchQueryService['listMatches']>>;
    page: number;
    limit: number;
    total: number;
  }> {
    const page = normalizeInt(query.page, 1);
    const limit = normalizeInt(query.limit, 10);
    const filters: MatchFilters = {
      matchId: query.matchId,
      status: query.status,
    };

    const [items, total] = await Promise.all([
      this.matchQueryService.listMatches(page, limit, filters),
      this.matchQueryService.countMatches(filters),
    ]);

    return {
      items,
      page,
      limit,
      total,
    };
  }

  @Get(':matchId/ranking')
  async getRankingByMatchId(@Param('matchId') matchId: string) {
    const match = await this.matchQueryService.getMatchById(matchId);

    if (!match) {
      throw new NotFoundException(ERROR_MESSAGES.MATCH_NOT_FOUND);
    }

    if (match.status === 'invalid') {
      throw new UnprocessableEntityException(ERROR_MESSAGES.INVALID_MATCH);
    }

    const ranking = await this.rankingQueryService.getRankingByMatchId(matchId);

    if (!ranking) {
      throw new NotFoundException(ERROR_MESSAGES.RANKING_NOT_FOUND);
    }

    return ranking;
  }
}

function normalizeInt(value: number | string | undefined, fallback: number): number {
  const numeric = typeof value === 'string' ? Number(value) : value;

  if (typeof numeric !== 'number' || Number.isNaN(numeric)) {
    return fallback;
  }

  const integerValue = Math.floor(numeric);

  if (integerValue < 1) {
    return fallback;
  }

  return integerValue;
}
