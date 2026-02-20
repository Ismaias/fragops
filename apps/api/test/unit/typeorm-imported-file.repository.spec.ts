import { DataSource } from 'typeorm';
import { ImportedFileStatus } from '@/modules/log-ingestion/infra/persistence/typeorm/entities';
import { TypeOrmImportedFileRepository } from '@/modules/log-ingestion/infra/repositories/typeorm-imported-file.repository';

describe('TypeOrmImportedFileRepository', () => {
  it('returns shouldProcess false and marks record as skipped when hash already processed', async () => {
    const existing = {
      id: 'imp-1',
      fileName: 'old.log',
      fileHash: 'a'.repeat(64),
      sizeBytes: 100,
      status: ImportedFileStatus.PROCESSED,
      processedAt: new Date('2026-01-01T10:00:00.000Z'),
    };
    const findOne = jest.fn().mockResolvedValue(existing);
    const save = jest.fn().mockResolvedValue(existing);
    const repositoryApi = { findOne, save };
    const dataSource = {
      getRepository: jest.fn().mockReturnValue(repositoryApi),
    } as unknown as DataSource;

    const repository = new TypeOrmImportedFileRepository(dataSource);
    const result = await repository.upsertByHash({
      fileName: 'new.log',
      fileHash: 'a'.repeat(64),
      sizeBytes: 110,
    });

    expect(result).toEqual({ id: 'imp-1', shouldProcess: false });
    expect(save).toHaveBeenCalledWith(
      expect.objectContaining({
        status: ImportedFileStatus.SKIPPED,
      }),
    );
  });

  it('returns shouldProcess true and resets processedAt for failed hash retry', async () => {
    const existing = {
      id: 'imp-2',
      fileName: 'old.log',
      fileHash: 'b'.repeat(64),
      sizeBytes: 100,
      status: ImportedFileStatus.FAILED,
      processedAt: new Date('2026-01-01T10:00:00.000Z'),
    };
    const findOne = jest.fn().mockResolvedValue(existing);
    const save = jest.fn().mockResolvedValue(existing);
    const repositoryApi = { findOne, save };
    const dataSource = {
      getRepository: jest.fn().mockReturnValue(repositoryApi),
    } as unknown as DataSource;

    const repository = new TypeOrmImportedFileRepository(dataSource);
    const result = await repository.upsertByHash({
      fileName: 'retry.log',
      fileHash: 'b'.repeat(64),
      sizeBytes: 120,
    });

    expect(result).toEqual({ id: 'imp-2', shouldProcess: true });
    expect(save).toHaveBeenCalledWith(
      expect.objectContaining({
        status: ImportedFileStatus.FAILED,
        processedAt: null,
      }),
    );
  });

  it('creates a new record with shouldProcess true for unseen hash', async () => {
    const created = {
      id: 'imp-3',
      fileName: 'new.log',
      fileHash: 'c'.repeat(64),
      sizeBytes: 80,
      status: ImportedFileStatus.FAILED,
      processedAt: null,
    };
    const findOne = jest.fn().mockResolvedValue(null);
    const create = jest.fn().mockReturnValue(created);
    const save = jest.fn().mockResolvedValue(created);
    const repositoryApi = { findOne, create, save };
    const dataSource = {
      getRepository: jest.fn().mockReturnValue(repositoryApi),
    } as unknown as DataSource;

    const repository = new TypeOrmImportedFileRepository(dataSource);
    const result = await repository.upsertByHash({
      fileName: 'new.log',
      fileHash: 'c'.repeat(64),
      sizeBytes: 80,
    });

    expect(result).toEqual({ id: 'imp-3', shouldProcess: true });
    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({
        status: ImportedFileStatus.FAILED,
      }),
    );
  });

  it('lists recent records ordered by updatedAt with limit', async () => {
    const find = jest.fn().mockResolvedValue([
      {
        id: 'imp-2',
        fileName: 'newer.log',
        status: ImportedFileStatus.PROCESSED,
        updatedAt: new Date('2026-01-01T10:00:02.000Z'),
      },
      {
        id: 'imp-1',
        fileName: 'older.log',
        status: ImportedFileStatus.FAILED,
        updatedAt: new Date('2026-01-01T10:00:01.000Z'),
      },
    ]);

    const dataSource = {
      getRepository: jest.fn().mockReturnValue({
        find,
      }),
    } as unknown as DataSource;

    const repository = new TypeOrmImportedFileRepository(dataSource);
    const result = await repository.listRecent(2);

    expect(find).toHaveBeenCalledWith({
      order: { updatedAt: 'DESC' },
      take: 2,
    });
    expect(result).toEqual([
      expect.objectContaining({
        id: 'imp-2',
        fileName: 'newer.log',
        status: 'processed',
      }),
      expect.objectContaining({
        id: 'imp-1',
        fileName: 'older.log',
        status: 'failed',
      }),
    ]);
  });
});
