import { LogImportStatus } from '@/modules/log-ingestion/application/contracts/i-log-import.service';

export interface UpsertImportedFileInput {
  fileName: string;
  fileHash: string;
  sizeBytes: number;
}

export interface UpsertImportedFileResult {
  id: string;
  shouldProcess: boolean;
}

export interface ImportedFileHistoryRecord {
  id: string;
  fileName: string;
  status: ImportedFilePersistenceStatus;
  updatedAt: Date;
}

export interface IImportedFileRepository {
  upsertByHash(
    input: UpsertImportedFileInput,
  ): Promise<UpsertImportedFileResult>;
  markProcessed(id: string, processedAt: Date): Promise<void>;
  markFailed(id: string): Promise<void>;
  listRecent(limit: number): Promise<ImportedFileHistoryRecord[]>;
}

export type ImportedFilePersistenceStatus = Extract<
  LogImportStatus,
  'processed' | 'failed' | 'skipped'
>;
