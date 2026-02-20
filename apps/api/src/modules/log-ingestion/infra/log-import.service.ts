import { Inject, Injectable } from '@nestjs/common';
import { createHash, randomUUID } from 'node:crypto';
import {
  ILogImportService,
  LogImportResult,
} from '@/modules/log-ingestion/application/contracts/i-log-import.service';
import { parseLogContent } from '@/modules/log-ingestion/domain/log-parser';
import type { IImportedFileRepository } from '@/modules/log-ingestion/domain/ports/i-imported-file.repository';
import type { IMatchRepository } from '@/modules/matches/domain/ports/i-match.repository';
import { SERVICE_TOKENS } from '@/shared/kernel/tokens/service-tokens';

@Injectable()
export class LogImportService implements ILogImportService {
  constructor(
    @Inject(SERVICE_TOKENS.MATCH_REPOSITORY)
    private readonly matchRepository: IMatchRepository,
    @Inject(SERVICE_TOKENS.IMPORTED_FILE_REPOSITORY)
    private readonly importedFileRepository: IImportedFileRepository,
  ) {}

  async importFromContent(content: string, fileName: string): Promise<LogImportResult> {
    const fileHash = createHash('sha256').update(content).digest('hex');
    const sizeBytes = Buffer.byteLength(content, 'utf8');
    const importFile = await this.importedFileRepository.upsertByHash({
      fileName,
      fileHash,
      sizeBytes,
    });

    try {
      const parsed = parseLogContent(content);

      await this.matchRepository.replaceAll(parsed.matches);
      await this.importedFileRepository.markProcessed(importFile.id, new Date());

      return {
        importId: randomUUID(),
        status: 'processed',
        matchesProcessed: parsed.matchesProcessed,
        matchesInvalid: parsed.matchesInvalid,
      };
    } catch (error) {
      await this.importedFileRepository.markFailed(importFile.id);
      throw error;
    }
  }
}
