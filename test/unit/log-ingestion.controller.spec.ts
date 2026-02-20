import { LogIngestionController } from '@/modules/log-ingestion/api/log-ingestion.controller';
import { ERROR_MESSAGES } from '@/shared/exceptions/error-messages';
import type { ILogImportService } from '@/modules/log-ingestion/application/contracts/i-log-import.service';

describe('LogIngestionController', () => {
  let controller: LogIngestionController;
  let logImportService: jest.Mocked<ILogImportService>;

  beforeEach(() => {
    logImportService = {
      importFromContent: jest.fn().mockResolvedValue({
        importId: 'imp_123',
        status: 'processed',
        matchesProcessed: 1,
      }),
    };

    controller = new LogIngestionController(logImportService);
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

    expect(logImportService.importFromContent).toHaveBeenCalledWith('sample log', 'valid.log');
  });
});
