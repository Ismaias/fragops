import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import {
  ImportedFileHistoryRecord,
  IImportedFileRepository,
  UpsertImportedFileInput,
  UpsertImportedFileResult,
} from '@/modules/log-ingestion/domain/ports/i-imported-file.repository';

interface ImportedFileState {
  id: string;
  fileName: string;
  fileHash: string;
  sizeBytes: number;
  status: 'processed' | 'failed' | 'skipped';
  processedAt: Date | null;
  updatedAt: Date;
}

@Injectable()
export class InMemoryImportedFileRepository implements IImportedFileRepository {
  private readonly recordsById = new Map<string, ImportedFileState>();
  private readonly fileHashToId = new Map<string, string>();

  async upsertByHash(
    input: UpsertImportedFileInput,
  ): Promise<UpsertImportedFileResult> {
    const now = new Date();
    const existingId = this.fileHashToId.get(input.fileHash);

    if (existingId) {
      const existing = this.recordsById.get(existingId);
      const shouldProcess = existing?.status !== 'processed';

      if (existing) {
        existing.fileName = input.fileName;
        existing.sizeBytes = input.sizeBytes;
        existing.status = shouldProcess ? 'failed' : 'skipped';
        existing.processedAt = shouldProcess ? null : existing.processedAt;
        existing.updatedAt = now;
      }

      return { id: existingId, shouldProcess };
    }

    const id = `imp_${randomUUID()}`;
    const state: ImportedFileState = {
      id,
      fileName: input.fileName,
      fileHash: input.fileHash,
      sizeBytes: input.sizeBytes,
      status: 'failed',
      processedAt: null,
      updatedAt: now,
    };

    this.recordsById.set(id, state);
    this.fileHashToId.set(input.fileHash, id);

    return { id, shouldProcess: true };
  }

  async markProcessed(id: string, processedAt: Date): Promise<void> {
    const state = this.recordsById.get(id);

    if (!state) {
      return;
    }

    state.status = 'processed';
    state.processedAt = processedAt;
    state.updatedAt = new Date();
  }

  async markFailed(id: string): Promise<void> {
    const state = this.recordsById.get(id);

    if (!state) {
      return;
    }

    state.status = 'failed';
    state.processedAt = null;
    state.updatedAt = new Date();
  }

  async listRecent(limit: number): Promise<ImportedFileHistoryRecord[]> {
    const records = [...this.recordsById.values()]
      .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime())
      .slice(0, limit);

    return records.map((record) => ({
      id: record.id,
      fileName: record.fileName,
      status: record.status,
      updatedAt: record.updatedAt,
    }));
  }
}
