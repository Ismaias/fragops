import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { LogImportService } from '@/modules/log-ingestion/infra/log-import.service';
import { InMemoryMatchRepository } from '@/modules/matches/infra/repositories/in-memory-match.repository';

describe('LogImportService', () => {
  let service: LogImportService;

  beforeEach(() => {
    service = new LogImportService(new InMemoryMatchRepository());
  });

  it('processes multiple matches from a valid log file', async () => {
    const content = readFileSync(join(process.cwd(), 'test/e2e/fixtures/logs/valid-multi-match.log'), 'utf8');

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
    const content = readFileSync(join(process.cwd(), 'test/e2e/fixtures/logs/invalid-time-order.log'), 'utf8');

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
      join(process.cwd(), 'test/e2e/fixtures/logs/invalid-over-20-players.log'),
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
    const content = readFileSync(join(process.cwd(), 'test/e2e/fixtures/logs/mixed-valid-invalid.log'), 'utf8');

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
    const content = readFileSync(join(process.cwd(), 'test/e2e/fixtures/logs/malformed-lines.log'), 'utf8');

    const result = await service.importFromContent(content, 'malformed-lines.log');

    expect(result).toEqual(
      expect.objectContaining({
        importId: expect.any(String),
        status: 'processed',
        matchesProcessed: 1,
      }),
    );
  });
});
