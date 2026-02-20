import { parseLogContent } from '@/modules/log-ingestion/domain/log-parser';
import { InMemoryMatchRepository } from '@/modules/matches/infra/repositories/in-memory-match.repository';

describe('InMemoryMatchRepository', () => {
  let repository: InMemoryMatchRepository;

  beforeEach(() => {
    repository = new InMemoryMatchRepository();
  });

  it('keeps existing matches when upserting a different match id', async () => {
    const firstBatch = parseLogContent(
      [
        '01/01/2024 00:00:00 - New match 100 has started',
        '01/01/2024 00:00:01 - Alpha killed Bravo using M16',
        '01/01/2024 00:00:02 - Match 100 has ended',
      ].join('\n'),
    );
    const secondBatch = parseLogContent(
      [
        '01/01/2024 00:01:00 - New match 101 has started',
        '01/01/2024 00:01:01 - Delta killed Echo using AK47',
        '01/01/2024 00:01:02 - Match 101 has ended',
      ].join('\n'),
    );

    await repository.upsertMany(firstBatch.matches);
    await repository.upsertMany(secondBatch.matches);

    const matches = await repository.findAll();
    expect(matches).toHaveLength(2);
    expect(matches.map((match) => match.getId()).sort()).toEqual(['100', '101']);
  });

  it('overwrites only the conflicting match id when upserting', async () => {
    const firstVersion = parseLogContent(
      [
        '01/01/2024 00:00:00 - New match 900 has started',
        '01/01/2024 00:00:01 - Alpha killed Bravo using M16',
        '01/01/2024 00:00:02 - Match 900 has ended',
      ].join('\n'),
    );
    const secondVersion = parseLogContent(
      [
        '01/01/2024 00:00:00 - New match 900 has started',
        '01/01/2024 00:00:01 - Delta killed Echo using AK47',
        '01/01/2024 00:00:02 - Match 900 has ended',
      ].join('\n'),
    );

    await repository.upsertMany(firstVersion.matches);
    await repository.upsertMany(secondVersion.matches);

    const match = await repository.findById('900');
    expect(match).not.toBeNull();
    expect(match?.toSnapshot().players.map((player) => player.nickname).sort()).toEqual([
      'Delta',
      'Echo',
    ]);
  });
});
