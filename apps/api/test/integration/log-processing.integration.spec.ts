import { Test, TestingModule } from '@nestjs/testing';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { LogIngestionModule } from '@/modules/log-ingestion/log-ingestion.module';
import {
  ILogImportService,
  LogImportResult,
} from '@/modules/log-ingestion/application/contracts/i-log-import.service';
import { MatchesModule } from '@/modules/matches/matches.module';
import { IMatchQueryService } from '@/modules/matches/application/contracts/i-match-query.service';
import { RankingModule } from '@/modules/ranking/ranking.module';
import { IRankingQueryService } from '@/modules/ranking/application/contracts/i-ranking-query.service';
import { SERVICE_TOKENS } from '@/shared/kernel/tokens/service-tokens';

describe('Log processing integration', () => {
  let logImportService: ILogImportService;
  let matchQueryService: IMatchQueryService;
  let rankingQueryService: IRankingQueryService;

  beforeEach(async () => {
    const moduleRef: TestingModule = await Test.createTestingModule({
      imports: [LogIngestionModule, MatchesModule, RankingModule],
    }).compile();

    logImportService = moduleRef.get<ILogImportService>(SERVICE_TOKENS.LOG_IMPORT_SERVICE);
    matchQueryService = moduleRef.get<IMatchQueryService>(SERVICE_TOKENS.MATCH_QUERY_SERVICE);
    rankingQueryService = moduleRef.get<IRankingQueryService>(SERVICE_TOKENS.RANKING_QUERY_SERVICE);
  });

  it('processes a valid log and exposes matches in query service', async () => {
    const content = readFileSync(join(process.cwd(), 'apps/api/test/e2e/fixtures/logs/valid-multi-match.log'), 'utf8');

    const importResult: LogImportResult = await logImportService.importFromContent(content, 'valid.log');

    expect(importResult).toEqual(
      expect.objectContaining({
        status: 'processed',
        matchesProcessed: 2,
      }),
    );

    const matches = await matchQueryService.listMatches(1, 20);

    expect(matches).toHaveLength(2);
    expect(matches).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ matchId: '100' }),
        expect.objectContaining({ matchId: '101' }),
      ]),
    );
    expect(matches[0]).toEqual(expect.objectContaining({ matchId: '101' }));
    expect(matches[1]).toEqual(expect.objectContaining({ matchId: '100' }));
  });

  it('returns ordered ranking for a valid match', async () => {
    const content = readFileSync(join(process.cwd(), 'apps/api/test/e2e/fixtures/logs/valid-multi-match.log'), 'utf8');
    await logImportService.importFromContent(content, 'valid.log');

    const ranking = await rankingQueryService.getRankingByMatchId('100');

    expect(ranking).not.toBeNull();
    expect(ranking).toEqual(
      expect.objectContaining({
        matchId: '100',
        players: expect.arrayContaining([
          expect.objectContaining({
            nickname: 'Alpha',
            frags: 1,
            deaths: 0,
            position: 1,
          }),
          expect.objectContaining({
            nickname: 'Bravo',
            frags: 1,
            deaths: 2,
            position: 2,
          }),
        ]),
      }),
    );
  });

  it('orders ranking by frags desc, deaths asc, and nickname asc', async () => {
    const content = readFileSync(join(process.cwd(), 'apps/api/test/e2e/fixtures/logs/ranking-order.log'), 'utf8');
    await logImportService.importFromContent(content, 'ranking-order.log');

    const ranking = await rankingQueryService.getRankingByMatchId('401');

    expect(ranking).not.toBeNull();
    expect(ranking?.players.slice(0, 3)).toEqual([
      expect.objectContaining({ nickname: 'Bravo', frags: 2, deaths: 0, position: 1 }),
      expect.objectContaining({ nickname: 'Aaron', frags: 2, deaths: 1, position: 2 }),
      expect.objectContaining({ nickname: 'Alpha', frags: 2, deaths: 1, position: 3 }),
    ]);
  });

  it('lists all matches by default and supports status filtering', async () => {
    const content = readFileSync(join(process.cwd(), 'apps/api/test/e2e/fixtures/logs/mixed-valid-invalid.log'), 'utf8');
    await logImportService.importFromContent(content, 'mixed-valid-invalid.log');

    const allMatches = await matchQueryService.listMatches(1, 20);
    const validMatches = await matchQueryService.listMatches(1, 20, { status: 'valid' });
    const invalidMatches = await matchQueryService.listMatches(1, 20, { status: 'invalid' });

    expect(allMatches).toHaveLength(2);
    expect(allMatches).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ matchId: '600', status: 'valid' }),
        expect.objectContaining({ matchId: '601', status: 'invalid' }),
      ]),
    );
    expect(validMatches).toHaveLength(1);
    expect(validMatches[0]).toEqual(expect.objectContaining({ matchId: '600', status: 'valid' }));
    expect(invalidMatches).toHaveLength(1);
    expect(invalidMatches[0]).toEqual(expect.objectContaining({ matchId: '601', status: 'invalid' }));
  });
});
