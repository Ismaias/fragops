import { Inject, Injectable, Logger, UnprocessableEntityException } from '@nestjs/common';
import { createHash, randomUUID } from 'node:crypto';
import {
  ILogImportService,
  LogImportResult,
} from '@/modules/log-ingestion/application/contracts/i-log-import.service';
import { parseLogContent } from '@/modules/log-ingestion/domain/log-parser';
import type { IImportedFileRepository } from '@/modules/log-ingestion/domain/ports/i-imported-file.repository';
import type { IMatchRepository } from '@/modules/matches/domain/ports/i-match.repository';
import { ERROR_MESSAGES } from '@/shared/exceptions/error-messages';
import { SERVICE_TOKENS } from '@/shared/kernel/tokens/service-tokens';

@Injectable()
export class LogImportService implements ILogImportService {
  private readonly logger = new Logger(LogImportService.name);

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

    if (!importFile.shouldProcess) {
      this.logger.log(
        JSON.stringify({
          event: 'log_import',
          status: 'skipped',
          fileHash,
          shouldProcess: false,
          matchesProcessed: 0,
        }),
      );
      return {
        importId: randomUUID(),
        status: 'skipped',
        matchesProcessed: 0,
        matchesInvalid: 0,
      };
    }

    try {
      const parsed = parseLogContent(content);

      if (parsed.matches.length === 0) {
        throw new UnprocessableEntityException(ERROR_MESSAGES.NO_MATCHES_FOUND);
      }

      await this.matchRepository.upsertMany(parsed.matches);
      await this.importedFileRepository.markProcessed(importFile.id, new Date());

      this.logger.log(
        JSON.stringify({
          event: 'log_import',
          status: 'processed',
          fileHash,
          shouldProcess: true,
          matchesProcessed: parsed.matchesProcessed,
        }),
      );

      return {
        importId: randomUUID(),
        status: 'processed',
        matchesProcessed: parsed.matchesProcessed,
        matchesInvalid: parsed.matchesInvalid,
      };
    } catch (error) {
      await this.importedFileRepository.markFailed(importFile.id);
      this.logger.error(
        JSON.stringify({
          event: 'log_import',
          status: 'failed',
          fileHash,
          shouldProcess: true,
        }),
      );
      throw error;
    }
  }
}
