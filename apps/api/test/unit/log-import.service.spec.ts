import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { LogImportService } from '@/modules/log-ingestion/infra/log-import.service';
import { InMemoryImportedFileRepository } from '@/modules/log-ingestion/infra/repositories/in-memory-imported-file.repository';
import { IMatchRepository } from '@/modules/matches/domain/ports/i-match.repository';
import { InMemoryMatchRepository } from '@/modules/matches/infra/repositories/in-memory-match.repository';
import { ERROR_MESSAGES } from '@/shared/exceptions/error-messages';

describe('LogImportService', () => {
  let service: LogImportService;
  let matchRepository: IMatchRepository;
  let importedFileRepository: InMemoryImportedFileRepository;

  beforeEach(() => {
    matchRepository = new InMemoryMatchRepository();
    importedFileRepository = new InMemoryImportedFileRepository();
    service = new LogImportService(matchRepository, importedFileRepository);
  });

  it('processes multiple matches from a valid log file', async () => {
    const content = readFileSync(join(process.cwd(), 'apps/api/test/e2e/fixtures/logs/valid-multi-match.log'), 'utf8');

    const result = await service.importFromContent(content, 'valid-multi-match.log');

    expect(result).toEqual(
      expect.objectContaining({
        importId: expect.any(String),
        status: 'processed',
        matchesProcessed: 2,
      }),
    );
  });

  it('does not count invalid matches with out-of-order events', async () => {
    const content = readFileSync(join(process.cwd(), 'apps/api/test/e2e/fixtures/logs/invalid-time-order.log'), 'utf8');

    const result = await service.importFromContent(content, 'invalid-time-order.log');

    expect(result).toEqual(
      expect.objectContaining({
        importId: expect.any(String),
        status: 'processed',
        matchesProcessed: 0,
      }),
    );
  });

  it('does not count invalid matches with more than 20 players', async () => {
    const content = readFileSync(
      join(process.cwd(), 'apps/api/test/e2e/fixtures/logs/invalid-over-20-players.log'),
      'utf8',
    );

    const result = await service.importFromContent(content, 'invalid-over-20-players.log');

    expect(result).toEqual(
      expect.objectContaining({
        importId: expect.any(String),
        status: 'processed',
        matchesProcessed: 0,
      }),
    );
  });

  it('processes valid matches and ignores invalid ones in the same file', async () => {
    const content = readFileSync(join(process.cwd(), 'apps/api/test/e2e/fixtures/logs/mixed-valid-invalid.log'), 'utf8');

    const result = await service.importFromContent(content, 'mixed-valid-invalid.log');

    expect(result).toEqual(
      expect.objectContaining({
        importId: expect.any(String),
        status: 'processed',
        matchesProcessed: 1,
      }),
    );
  });

  it('keeps processing when malformed lines are present', async () => {
    const content = readFileSync(join(process.cwd(), 'apps/api/test/e2e/fixtures/logs/malformed-lines.log'), 'utf8');

    const result = await service.importFromContent(content, 'malformed-lines.log');

    expect(result).toEqual(
      expect.objectContaining({
        importId: expect.any(String),
        status: 'processed',
        matchesProcessed: 1,
      }),
    );
  });

  it('marks imported file as failed when repository write throws', async () => {
    const content = readFileSync(join(process.cwd(), 'apps/api/test/e2e/fixtures/logs/valid-multi-match.log'), 'utf8');
    const failingRepository: IMatchRepository = {
      upsertMany: jest.fn().mockRejectedValue(new Error('db down')),
      findById: jest.fn(),
      findAll: jest.fn(),
    };
    const markFailedSpy = jest.spyOn(importedFileRepository, 'markFailed');
    const failingService = new LogImportService(failingRepository, importedFileRepository);

    await expect(failingService.importFromContent(content, 'valid-multi-match.log')).rejects.toThrow('db down');
    expect(markFailedSpy).toHaveBeenCalledTimes(1);
  });

  it('returns skipped when importing the same processed hash again', async () => {
    const content = readFileSync(join(process.cwd(), 'apps/api/test/e2e/fixtures/logs/valid-multi-match.log'), 'utf8');
    const upsertManySpy = jest.spyOn(matchRepository, 'upsertMany');

    const first = await service.importFromContent(content, 'valid-multi-match.log');
    const second = await service.importFromContent(content, 'valid-multi-match.log');

    expect(first.status).toBe('processed');
    expect(second).toEqual(
      expect.objectContaining({
        importId: expect.any(String),
        status: 'skipped',
        matchesProcessed: 0,
        matchesInvalid: 0,
      }),
    );
    expect(upsertManySpy).toHaveBeenCalledTimes(1);
  });

  it('retries processing when same hash previously failed', async () => {
    const content = readFileSync(join(process.cwd(), 'apps/api/test/e2e/fixtures/logs/valid-multi-match.log'), 'utf8');
    const failingRepository: IMatchRepository = {
      upsertMany: jest.fn().mockRejectedValue(new Error('db down')),
      findById: jest.fn(),
      findAll: jest.fn(),
    };
    const failingService = new LogImportService(failingRepository, importedFileRepository);

    await expect(failingService.importFromContent(content, 'valid-multi-match.log')).rejects.toThrow('db down');

    const recoveredService = new LogImportService(matchRepository, importedFileRepository);
    const result = await recoveredService.importFromContent(content, 'valid-multi-match.log');

    expect(result.status).toBe('processed');
    expect(result.matchesProcessed).toBe(2);
  });

  it('fails with unprocessable entity when file has no parseable matches', async () => {
    const markFailedSpy = jest.spyOn(importedFileRepository, 'markFailed');

    await expect(service.importFromContent('just some random line', 'empty.log')).rejects.toEqual(
      expect.objectContaining({
        message: ERROR_MESSAGES.NO_MATCHES_FOUND,
      }),
    );
    expect(markFailedSpy).toHaveBeenCalledTimes(1);
  });

  it('stores file hash and marks import as processed on success', async () => {
    const content = readFileSync(join(process.cwd(), 'apps/api/test/e2e/fixtures/logs/valid-multi-match.log'), 'utf8');
    const upsertSpy = jest.spyOn(importedFileRepository, 'upsertByHash');
    const markProcessedSpy = jest.spyOn(importedFileRepository, 'markProcessed');

    await service.importFromContent(content, 'valid-multi-match.log');

    expect(upsertSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        fileName: 'valid-multi-match.log',
        fileHash: expect.stringMatching(/^[a-f0-9]{64}$/),
        sizeBytes: Buffer.byteLength(content, 'utf8'),
      }),
    );
    expect(markProcessedSpy).toHaveBeenCalledTimes(1);
  });
});
