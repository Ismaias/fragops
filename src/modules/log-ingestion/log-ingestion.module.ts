import { Module } from '@nestjs/common';
import { SERVICE_TOKENS } from '../../shared/kernel/tokens/service-tokens';
import { LogImportService } from './infra/log-import.service';

@Module({
  providers: [{ provide: SERVICE_TOKENS.LOG_IMPORT_SERVICE, useClass: LogImportService }],
  exports: [SERVICE_TOKENS.LOG_IMPORT_SERVICE],
})
export class LogIngestionModule {}
