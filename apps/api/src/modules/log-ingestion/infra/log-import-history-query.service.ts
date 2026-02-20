import { Inject, Injectable } from '@nestjs/common';
import {
  ILogImportHistoryQueryService,
  LogImportHistoryItem,
} from '@/modules/log-ingestion/application/contracts/i-log-import-history-query.service';
import type { IImportedFileRepository } from '@/modules/log-ingestion/domain/ports/i-imported-file.repository';
import { SERVICE_TOKENS } from '@/shared/kernel/tokens/service-tokens';

@Injectable()
export class LogImportHistoryQueryService
  implements ILogImportHistoryQueryService
{
  constructor(
    @Inject(SERVICE_TOKENS.IMPORTED_FILE_REPOSITORY)
    private readonly importedFileRepository: IImportedFileRepository,
  ) {}

  async listRecent(limit: number): Promise<LogImportHistoryItem[]> {
    const records = await this.importedFileRepository.listRecent(limit);

    return records.map((record) => ({
      id: record.id,
      fileName: record.fileName,
      status: record.status,
      requestedAt: record.updatedAt.toISOString(),
    }));
  }
}
