import { LogImportStatus } from '@/modules/log-ingestion/application/contracts/i-log-import.service';

export interface UpsertImportedFileInput {
  fileName: string;
  fileHash: string;
  sizeBytes: number;
}

export interface UpsertImportedFileResult {
  id: string;
}

export interface IImportedFileRepository {
  upsertByHash(input: UpsertImportedFileInput): Promise<UpsertImportedFileResult>;
  markProcessed(id: string, processedAt: Date): Promise<void>;
  markFailed(id: string): Promise<void>;
}

export type ImportedFilePersistenceStatus = Extract<LogImportStatus, 'processed' | 'failed' | 'skipped'>;
