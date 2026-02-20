import { LogIngestionController } from '@/modules/log-ingestion/api/log-ingestion.controller';
import { ERROR_MESSAGES } from '@/shared/exceptions/error-messages';
import type { ILogImportHistoryQueryService } from '@/modules/log-ingestion/application/contracts/i-log-import-history-query.service';
import type { ILogImportService } from '@/modules/log-ingestion/application/contracts/i-log-import.service';

describe('LogIngestionController', () => {
  let controller: LogIngestionController;
  let logImportService: jest.Mocked<ILogImportService>;
  let logImportHistoryQueryService: jest.Mocked<ILogImportHistoryQueryService>;

  beforeEach(() => {
    logImportService = {
      importFromContent: jest.fn().mockResolvedValue({
        importId: 'imp_123',
        status: 'processed',
        matchesProcessed: 1,
      }),
    };
    logImportHistoryQueryService = {
      listRecent: jest.fn().mockResolvedValue([]),
    };

    controller = new LogIngestionController(
      logImportService,
      logImportHistoryQueryService,
    );
  });

  it('returns import history with default limit', async () => {
    await controller.listImportHistory({});

    expect(logImportHistoryQueryService.listRecent).toHaveBeenCalledWith(5);
  });

  it('returns import history with explicit limit', async () => {
    await controller.listImportHistory({ limit: 3 });

    expect(logImportHistoryQueryService.listRecent).toHaveBeenCalledWith(3);
  });

  it('returns bad request when file is missing', async () => {
    await expect(controller.importLog(undefined as never)).rejects.toEqual(
      expect.objectContaining({
        message: ERROR_MESSAGES.FILE_REQUIRED,
      }),
    );
  });

  it('returns bad request when extension is invalid', async () => {
    const file = {
      originalname: 'invalid.csv',
      size: 10,
      buffer: Buffer.from('content'),
    };

    await expect(controller.importLog(file)).rejects.toEqual(
      expect.objectContaining({
        message: ERROR_MESSAGES.INVALID_FILE_FORMAT,
      }),
    );
  });

  it('returns payload too large when file exceeds limit', async () => {
    const file = {
      originalname: 'valid.log',
      size: 10 * 1024 * 1024 + 1,
      buffer: Buffer.from('content'),
    };

    await expect(controller.importLog(file)).rejects.toEqual(
      expect.objectContaining({
        message: ERROR_MESSAGES.FILE_SIZE_LIMIT_EXCEEDED,
      }),
    );
  });

  it('forwards content to service when file is valid', async () => {
    const file = {
      originalname: 'valid.log',
      size: 100,
      buffer: Buffer.from('sample log'),
    };

    await controller.importLog(file);

    expect(logImportService.importFromContent).toHaveBeenCalledWith(
      'sample log',
      'valid.log',
    );
  });
});
