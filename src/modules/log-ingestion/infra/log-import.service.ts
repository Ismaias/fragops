import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { ILogImportService, LogImportResult } from '../application/contracts/i-log-import.service';

@Injectable()
export class LogImportService implements ILogImportService {
  async importFromContent(_content: string, _fileName: string): Promise<LogImportResult> {
    return {
      importId: randomUUID(),
      status: 'processed',
      matchesProcessed: 0,
    };
  }
}
