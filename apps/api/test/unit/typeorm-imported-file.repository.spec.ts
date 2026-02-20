import { DataSource } from 'typeorm';
import { ImportedFileStatus } from '@/modules/log-ingestion/infra/persistence/typeorm/entities';
import { TypeOrmImportedFileRepository } from '@/modules/log-ingestion/infra/repositories/typeorm-imported-file.repository';

describe('TypeOrmImportedFileRepository', () => {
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
