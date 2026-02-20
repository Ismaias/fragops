import { InMemoryImportedFileRepository } from '@/modules/log-ingestion/infra/repositories/in-memory-imported-file.repository';

describe('InMemoryImportedFileRepository', () => {
  let repository: InMemoryImportedFileRepository;

  beforeEach(() => {
    jest.useFakeTimers();
    repository = new InMemoryImportedFileRepository();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('returns records ordered by most recent update', async () => {
    jest.setSystemTime(new Date('2026-01-01T10:00:00.000Z'));
    const first = await repository.upsertByHash({
      fileName: 'first.log',
      fileHash: 'a'.repeat(64),
      sizeBytes: 100,
    });

    jest.setSystemTime(new Date('2026-01-01T10:00:01.000Z'));
    const second = await repository.upsertByHash({
      fileName: 'second.log',
      fileHash: 'b'.repeat(64),
      sizeBytes: 110,
    });

    jest.setSystemTime(new Date('2026-01-01T10:00:02.000Z'));
    await repository.markProcessed(first.id, new Date());

    const recent = await repository.listRecent(2);

    expect(recent).toHaveLength(2);
    expect(recent[0].id).toBe(first.id);
    expect(recent[1].id).toBe(second.id);
  });

  it('applies the requested limit', async () => {
    jest.setSystemTime(new Date('2026-01-01T10:00:00.000Z'));
    await repository.upsertByHash({
      fileName: 'first.log',
      fileHash: '1'.repeat(64),
      sizeBytes: 100,
    });
    jest.setSystemTime(new Date('2026-01-01T10:00:01.000Z'));
    await repository.upsertByHash({
      fileName: 'second.log',
      fileHash: '2'.repeat(64),
      sizeBytes: 100,
    });
    jest.setSystemTime(new Date('2026-01-01T10:00:02.000Z'));
    await repository.upsertByHash({
      fileName: 'third.log',
      fileHash: '3'.repeat(64),
      sizeBytes: 100,
    });

    const recent = await repository.listRecent(2);

    expect(recent).toHaveLength(2);
    expect(recent.map((item) => item.fileName)).toEqual([
      'third.log',
      'second.log',
    ]);
  });

  it('returns shouldProcess false and marks status as skipped when hash is already processed', async () => {
    const first = await repository.upsertByHash({
      fileName: 'processed.log',
      fileHash: 'p'.repeat(64),
      sizeBytes: 120,
    });
    await repository.markProcessed(first.id, new Date('2026-01-01T10:00:00.000Z'));

    const second = await repository.upsertByHash({
      fileName: 'processed.log',
      fileHash: 'p'.repeat(64),
      sizeBytes: 120,
    });

    expect(second).toEqual({
      id: first.id,
      shouldProcess: false,
    });

    const [record] = await repository.listRecent(1);
    expect(record.status).toBe('skipped');
  });

  it('returns shouldProcess true when hash exists but previous status is failed', async () => {
    const first = await repository.upsertByHash({
      fileName: 'failed.log',
      fileHash: 'f'.repeat(64),
      sizeBytes: 120,
    });
    await repository.markFailed(first.id);

    const second = await repository.upsertByHash({
      fileName: 'failed.log',
      fileHash: 'f'.repeat(64),
      sizeBytes: 120,
    });

    expect(second).toEqual({
      id: first.id,
      shouldProcess: true,
    });
  });
});
