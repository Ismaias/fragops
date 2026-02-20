import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LogIngestionController } from '@/modules/log-ingestion/api/log-ingestion.controller';
import { LogImportHistoryQueryService } from '@/modules/log-ingestion/infra/log-import-history-query.service';
import { LogImportService } from '@/modules/log-ingestion/infra/log-import.service';
import { ImportedFileOrmEntity } from '@/modules/log-ingestion/infra/persistence/typeorm/entities';
import { InMemoryImportedFileRepository } from '@/modules/log-ingestion/infra/repositories/in-memory-imported-file.repository';
import { TypeOrmImportedFileRepository } from '@/modules/log-ingestion/infra/repositories/typeorm-imported-file.repository';
import { MatchRepositoryModule } from '@/modules/matches/match-repository.module';
import { SERVICE_TOKENS } from '@/shared/kernel/tokens/service-tokens';

const isTest = process.env.NODE_ENV === 'test';

@Module({
  imports: [
    ...(isTest ? [] : [TypeOrmModule.forFeature([ImportedFileOrmEntity])]),
    MatchRepositoryModule,
  ],
  controllers: [LogIngestionController],
  providers: [
    ...(isTest
      ? [
          InMemoryImportedFileRepository,
          {
            provide: SERVICE_TOKENS.IMPORTED_FILE_REPOSITORY,
            useExisting: InMemoryImportedFileRepository,
          },
        ]
      : [
          TypeOrmImportedFileRepository,
          {
            provide: SERVICE_TOKENS.IMPORTED_FILE_REPOSITORY,
            useExisting: TypeOrmImportedFileRepository,
          },
        ]),
    { provide: SERVICE_TOKENS.LOG_IMPORT_SERVICE, useClass: LogImportService },
    {
      provide: SERVICE_TOKENS.LOG_IMPORT_HISTORY_QUERY_SERVICE,
      useClass: LogImportHistoryQueryService,
    },
  ],
  exports: [
    SERVICE_TOKENS.LOG_IMPORT_SERVICE,
    SERVICE_TOKENS.LOG_IMPORT_HISTORY_QUERY_SERVICE,
  ],
})
export class LogIngestionModule {}
