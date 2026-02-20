import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseLogContent } from '@/modules/log-ingestion/domain/log-parser';

describe('Log parser', () => {
  it('parses multiple matches from a single file', () => {
    const content = readFileSync(join(process.cwd(), 'apps/api/test/e2e/fixtures/logs/valid-multi-match.log'), 'utf8');

    const result = parseLogContent(content);

    expect(result.matchesProcessed).toBe(2);
    expect(result.matches).toHaveLength(2);
    expect(result.matches.map((match) => match.getId())).toEqual(['100', '101']);
  });

  it('ignores malformed lines and keeps valid matches', () => {
    const content = readFileSync(join(process.cwd(), 'apps/api/test/e2e/fixtures/logs/malformed-lines.log'), 'utf8');

    const result = parseLogContent(content);

    expect(result.matchesProcessed).toBe(1);
    expect(result.matchesInvalid).toBe(0);
    expect(result.matches[0].toSnapshot()).toEqual(expect.objectContaining({ matchId: '700', status: 'valid' }));
  });

  it('keeps valid matches and flags invalid matches in mixed file', () => {
    const content = readFileSync(join(process.cwd(), 'apps/api/test/e2e/fixtures/logs/mixed-valid-invalid.log'), 'utf8');

    const result = parseLogContent(content);

    expect(result.matchesProcessed).toBe(1);
    expect(result.matchesInvalid).toBe(1);
    expect(result.matches[1].toSnapshot()).toEqual(
      expect.objectContaining({
        matchId: '601',
        status: 'invalid',
        invalidReason: 'invalid_time_order',
      }),
    );
  });
});
