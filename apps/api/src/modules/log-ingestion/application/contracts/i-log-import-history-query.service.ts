import { LogImportStatus } from '@/modules/log-ingestion/application/contracts/i-log-import.service';

export interface LogImportHistoryItem {
  id: string;
  fileName: string;
  status: LogImportStatus;
  requestedAt: string;
}

export interface ILogImportHistoryQueryService {
  listRecent(limit: number): Promise<LogImportHistoryItem[]>;
}
