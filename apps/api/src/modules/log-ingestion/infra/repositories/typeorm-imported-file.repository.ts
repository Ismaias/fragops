import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import {
  ImportedFileHistoryRecord,
  IImportedFileRepository,
  UpsertImportedFileInput,
  UpsertImportedFileResult,
} from '@/modules/log-ingestion/domain/ports/i-imported-file.repository';
import {
  ImportedFileOrmEntity,
  ImportedFileStatus,
} from '@/modules/log-ingestion/infra/persistence/typeorm/entities';

@Injectable()
export class TypeOrmImportedFileRepository implements IImportedFileRepository {
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  async upsertByHash(
    input: UpsertImportedFileInput,
  ): Promise<UpsertImportedFileResult> {
    const repository = this.dataSource.getRepository(ImportedFileOrmEntity);
    const existing = await repository.findOne({
      where: { fileHash: input.fileHash },
    });

    if (existing) {
      existing.fileName = input.fileName;
      existing.sizeBytes = input.sizeBytes;
      const shouldProcess = existing.status !== ImportedFileStatus.PROCESSED;
      existing.status = shouldProcess
        ? ImportedFileStatus.FAILED
        : ImportedFileStatus.SKIPPED;
      existing.processedAt = shouldProcess ? null : existing.processedAt;

      await repository.save(existing);
      return { id: existing.id, shouldProcess };
    }

    const created = repository.create({
      fileName: input.fileName,
      fileHash: input.fileHash,
      sizeBytes: input.sizeBytes,
      status: ImportedFileStatus.FAILED,
      processedAt: null,
    });

    const saved = await repository.save(created);
    return { id: saved.id, shouldProcess: true };
  }

  async markProcessed(id: string, processedAt: Date): Promise<void> {
    const repository = this.dataSource.getRepository(ImportedFileOrmEntity);

    await repository.update(
      { id },
      {
        status: ImportedFileStatus.PROCESSED,
        processedAt,
      },
    );
  }

  async markFailed(id: string): Promise<void> {
    const repository = this.dataSource.getRepository(ImportedFileOrmEntity);

    await repository.update(
      { id },
      {
        status: ImportedFileStatus.FAILED,
        processedAt: null,
      },
    );
  }

  async listRecent(limit: number): Promise<ImportedFileHistoryRecord[]> {
    const repository = this.dataSource.getRepository(ImportedFileOrmEntity);
    const records = await repository.find({
      order: { updatedAt: 'DESC' },
      take: limit,
    });

    return records.map((record) => ({
      id: record.id,
      fileName: record.fileName,
      status: record.status,
      updatedAt: record.updatedAt,
    }));
  }
}
