import { Module } from '@nestjs/common';
import { LogIngestionController } from '@/modules/log-ingestion/api/log-ingestion.controller';
import { LogImportService } from '@/modules/log-ingestion/infra/log-import.service';
import { MatchRepositoryModule } from '@/modules/matches/match-repository.module';
import { SERVICE_TOKENS } from '@/shared/kernel/tokens/service-tokens';

@Module({
  imports: [MatchRepositoryModule],
  controllers: [LogIngestionController],
  providers: [{ provide: SERVICE_TOKENS.LOG_IMPORT_SERVICE, useClass: LogImportService }],
  exports: [SERVICE_TOKENS.LOG_IMPORT_SERVICE],
})
export class LogIngestionModule {}
