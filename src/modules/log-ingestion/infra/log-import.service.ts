import { Inject, Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import {
  ILogImportService,
  LogImportResult,
} from '@/modules/log-ingestion/application/contracts/i-log-import.service';
import { parseLogContent } from '@/modules/log-ingestion/domain/log-parser';
import type { IMatchRepository } from '@/modules/matches/domain/ports/i-match.repository';
import { SERVICE_TOKENS } from '@/shared/kernel/tokens/service-tokens';

@Injectable()
export class LogImportService implements ILogImportService {
  constructor(
    @Inject(SERVICE_TOKENS.MATCH_REPOSITORY)
    private readonly matchRepository: IMatchRepository,
  ) {}

  async importFromContent(content: string, _fileName: string): Promise<LogImportResult> {
    const parsed = parseLogContent(content);

    this.matchRepository.replaceAll(parsed.matches);

    return {
      importId: randomUUID(),
      status: 'processed',
      matchesProcessed: parsed.matchesProcessed,
      matchesInvalid: parsed.matchesInvalid,
    };
  }
}
