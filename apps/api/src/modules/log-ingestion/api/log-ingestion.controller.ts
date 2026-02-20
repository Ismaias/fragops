import {
  BadRequestException,
  Controller,
  Get,
  HttpCode,
  Inject,
  PayloadTooLargeException,
  Post,
  Query,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { LogImportHistoryQueryDto } from '@/modules/log-ingestion/api/log-import-history-query.dto';
import type {
  ILogImportHistoryQueryService,
  LogImportHistoryItem,
} from '@/modules/log-ingestion/application/contracts/i-log-import-history-query.service';
import type {
  ILogImportService,
  LogImportResult,
} from '@/modules/log-ingestion/application/contracts/i-log-import.service';
import { ERROR_MESSAGES } from '@/shared/exceptions/error-messages';
import { SERVICE_TOKENS } from '@/shared/kernel/tokens/service-tokens';

const MAX_UPLOAD_SIZE = 10 * 1024 * 1024;
const SUPPORTED_EXTENSIONS = ['.log', '.txt'];
const DEFAULT_HISTORY_LIMIT = 5;

interface UploadedLogFile {
  originalname: string;
  size: number;
  buffer: Buffer;
}

@Controller('logs')
export class LogIngestionController {
  constructor(
    @Inject(SERVICE_TOKENS.LOG_IMPORT_SERVICE)
    private readonly logImportService: ILogImportService,
    @Inject(SERVICE_TOKENS.LOG_IMPORT_HISTORY_QUERY_SERVICE)
    private readonly logImportHistoryQueryService: ILogImportHistoryQueryService,
  ) {}

  @Get('imports/history')
  async listImportHistory(
    @Query() query: LogImportHistoryQueryDto,
  ): Promise<LogImportHistoryItem[]> {
    return this.logImportHistoryQueryService.listRecent(
      query.limit ?? DEFAULT_HISTORY_LIMIT,
    );
  }

  @Post('import')
  @HttpCode(200)
  @UseInterceptors(FileInterceptor('file'))
  async importLog(
    @UploadedFile() file?: UploadedLogFile,
  ): Promise<LogImportResult> {
    if (!file) {
      throw new BadRequestException(ERROR_MESSAGES.FILE_REQUIRED);
    }

    if (!hasValidExtension(file.originalname)) {
      throw new BadRequestException(ERROR_MESSAGES.INVALID_FILE_FORMAT);
    }

    if (file.size > MAX_UPLOAD_SIZE) {
      throw new PayloadTooLargeException(
        ERROR_MESSAGES.FILE_SIZE_LIMIT_EXCEEDED,
      );
    }

    return this.logImportService.importFromContent(
      file.buffer.toString('utf8'),
      file.originalname,
    );
  }
}

function hasValidExtension(fileName: string): boolean {
  const normalized = fileName.toLowerCase();
  return SUPPORTED_EXTENSIONS.some((extension) =>
    normalized.endsWith(extension),
  );
}
