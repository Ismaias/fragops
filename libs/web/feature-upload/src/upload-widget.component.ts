import { CommonModule } from '@angular/common';
import {
  ChangeDetectorRef,
  Component,
  EventEmitter,
  Output,
} from '@angular/core';
import { FragOpsApiService } from '@web/data-access-api';
import { ApiError, LogImportResult } from '@shared/contracts';
import { AlertComponent, CardComponent, LoadingComponent } from '@web/ui';

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const ACCEPTED_EXTENSIONS = ['.log', '.txt'];
const HISTORY_LIMIT = 10;

type ImportHistoryStatus = 'processing' | 'success' | 'error';

interface ImportHistoryItem {
  id: number;
  requestedAt: Date;
  fileName: string;
  status: ImportHistoryStatus;
}

@Component({
  selector: 'web-feature-upload-widget',
  standalone: true,
  imports: [CommonModule, CardComponent, AlertComponent, LoadingComponent],
  templateUrl: './upload-widget.component.html',
  styleUrl: './upload-widget.component.scss',
})
export class UploadWidgetComponent {
  @Output() uploaded = new EventEmitter<LogImportResult>();

  selectedFile: File | null = null;
  loading = false;
  successMessage = '';
  errorMessage = '';
  historyItems: ImportHistoryItem[] = [];
  private historySequence = 0;

  constructor(
    private readonly api: FragOpsApiService,
    private readonly cdr: ChangeDetectorRef,
  ) {}

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0] ?? null;

    this.successMessage = '';
    this.errorMessage = '';
    this.selectedFile = file;
    this.cdr.markForCheck();
  }

  submit(): void {
    if (!this.selectedFile) {
      this.errorMessage = 'Selecione um arquivo .log ou .txt para enviar.';
      this.cdr.markForCheck();
      return;
    }

    if (!isAcceptedExtension(this.selectedFile.name)) {
      this.errorMessage = 'Formato inválido. Use um arquivo .log ou .txt.';
      this.addHistoryItem(this.selectedFile.name, 'error');
      this.cdr.markForCheck();
      return;
    }

    if (this.selectedFile.size > MAX_FILE_SIZE) {
      this.errorMessage = 'Arquivo excede 10 MB.';
      this.addHistoryItem(this.selectedFile.name, 'error');
      this.cdr.markForCheck();
      return;
    }

    const historyEntryId = this.addHistoryItem(
      this.selectedFile.name,
      'processing',
    );

    this.loading = true;
    this.errorMessage = '';
    this.successMessage = '';
    this.cdr.markForCheck();

    this.api.uploadLog(this.selectedFile).subscribe({
      next: (result) => {
        this.loading = false;
        this.successMessage =
          result.matchesInvalid && result.matchesInvalid > 0
            ? `Importação concluída. ${result.matchesProcessed} partida(s) válidas e ${result.matchesInvalid} inválida(s).`
            : `Importação concluída. ${result.matchesProcessed} partida(s) processada(s).`;
        this.updateHistoryStatus(historyEntryId, 'success');
        this.uploaded.emit(result);
        this.cdr.markForCheck();
      },
      error: (error: ApiError) => {
        this.loading = false;
        this.errorMessage = error.message;
        this.updateHistoryStatus(historyEntryId, 'error');
        this.cdr.markForCheck();
      },
    });
  }

  formatDate(value: Date): string {
    return new Intl.DateTimeFormat('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(value);
  }

  getStatusLabel(status: ImportHistoryStatus): string {
    switch (status) {
      case 'success':
        return 'Concluído';
      case 'error':
        return 'Erro';
      default:
        return 'Processando';
    }
  }

  private addHistoryItem(
    fileName: string,
    status: ImportHistoryStatus,
  ): number {
    this.historySequence += 1;

    this.historyItems = [
      {
        id: this.historySequence,
        requestedAt: new Date(),
        fileName,
        status,
      },
      ...this.historyItems,
    ].slice(0, HISTORY_LIMIT);

    return this.historySequence;
  }

  private updateHistoryStatus(id: number, status: ImportHistoryStatus): void {
    this.historyItems = this.historyItems.map((item) => {
      if (item.id !== id) {
        return item;
      }

      return {
        ...item,
        status,
      };
    });
  }
}

function isAcceptedExtension(fileName: string): boolean {
  const lowerName = fileName.toLowerCase();
  return ACCEPTED_EXTENSIONS.some((extension) => lowerName.endsWith(extension));
}
