export type LogImportStatus = 'processed' | 'skipped' | 'failed';

export interface LogImportResult {
  importId: string;
  status: LogImportStatus;
  matchesProcessed: number;
}

export interface ILogImportService {
  importFromContent(content: string, fileName: string): Promise<LogImportResult>;
}
