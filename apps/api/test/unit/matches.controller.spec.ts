import { MatchesController } from '@/modules/matches/api/matches.controller';
import { ERROR_MESSAGES } from '@/shared/exceptions/error-messages';
import type { IMatchQueryService } from '@/modules/matches/application/contracts/i-match-query.service';
import type { IRankingQueryService } from '@/modules/ranking/application/contracts/i-ranking-query.service';

describe('MatchesController', () => {
  let controller: MatchesController;
  let matchQueryService: jest.Mocked<IMatchQueryService>;
  let rankingQueryService: jest.Mocked<IRankingQueryService>;

  beforeEach(() => {
    matchQueryService = {
      listMatches: jest.fn().mockResolvedValue([]),
      countMatches: jest.fn().mockResolvedValue(0),
      getMatchById: jest.fn(),
    };

    rankingQueryService = {
      getRankingByMatchId: jest.fn(),
    };

    controller = new MatchesController(matchQueryService, rankingQueryService);
  });

  it('uses default pagination with limit 10 when query params are missing', async () => {
    await controller.listMatches({} as never);

    expect(matchQueryService.listMatches).toHaveBeenCalledWith(
      1,
      10,
      expect.objectContaining({
        matchId: undefined,
        status: undefined,
      }),
    );
    expect(matchQueryService.countMatches).toHaveBeenCalledWith(
      expect.objectContaining({
        matchId: undefined,
        status: undefined,
      }),
    );
  });

  it('uses provided pagination values when query params are valid', async () => {
    await controller.listMatches({
      page: 2,
      limit: 15,
    } as never);

    expect(matchQueryService.listMatches).toHaveBeenCalledWith(
      2,
      15,
      expect.objectContaining({
        matchId: undefined,
        status: undefined,
      }),
    );
  });

  it('returns not found when match does not exist', async () => {
    matchQueryService.getMatchById.mockResolvedValue(null);

    await expect(controller.getRankingByMatchId('999999')).rejects.toEqual(
      expect.objectContaining({
        message: ERROR_MESSAGES.MATCH_NOT_FOUND,
      }),
    );
  });

  it('returns unprocessable entity when match is invalid', async () => {
    matchQueryService.getMatchById.mockResolvedValue({
      matchId: '300',
      players: 21,
      startedAt: new Date().toISOString(),
      endedAt: new Date().toISOString(),
      status: 'invalid',
    });

    await expect(controller.getRankingByMatchId('300')).rejects.toEqual(
      expect.objectContaining({
        message: ERROR_MESSAGES.INVALID_MATCH,
      }),
    );
  });

  it('returns not found when ranking is unavailable', async () => {
    matchQueryService.getMatchById.mockResolvedValue({
      matchId: '100',
      players: 2,
      startedAt: new Date().toISOString(),
      endedAt: new Date().toISOString(),
      status: 'valid',
    });
    rankingQueryService.getRankingByMatchId.mockResolvedValue(null);

    await expect(controller.getRankingByMatchId('100')).rejects.toEqual(
      expect.objectContaining({
        message: ERROR_MESSAGES.RANKING_NOT_FOUND,
      }),
    );
  });
});
