import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import {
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
}

@Injectable()
export class InMemoryImportedFileRepository implements IImportedFileRepository {
  private readonly recordsById = new Map<string, ImportedFileState>();
  private readonly fileHashToId = new Map<string, string>();

  async upsertByHash(input: UpsertImportedFileInput): Promise<UpsertImportedFileResult> {
    const existingId = this.fileHashToId.get(input.fileHash);

    if (existingId) {
      const existing = this.recordsById.get(existingId);

      if (existing) {
        existing.fileName = input.fileName;
        existing.sizeBytes = input.sizeBytes;
        existing.status = 'failed';
        existing.processedAt = null;
      }

      return { id: existingId };
    }

    const id = `imp_${randomUUID()}`;
    const state: ImportedFileState = {
      id,
      fileName: input.fileName,
      fileHash: input.fileHash,
      sizeBytes: input.sizeBytes,
      status: 'failed',
      processedAt: null,
    };

    this.recordsById.set(id, state);
    this.fileHashToId.set(input.fileHash, id);

    return { id };
  }

  async markProcessed(id: string, processedAt: Date): Promise<void> {
    const state = this.recordsById.get(id);

    if (!state) {
      return;
    }

    state.status = 'processed';
    state.processedAt = processedAt;
  }

  async markFailed(id: string): Promise<void> {
    const state = this.recordsById.get(id);

    if (!state) {
      return;
    }

    state.status = 'failed';
    state.processedAt = null;
  }
}
