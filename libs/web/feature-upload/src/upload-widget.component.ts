import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, EventEmitter, Output } from '@angular/core';
import { FragOpsApiService } from '@web/data-access-api';
import { ApiError, LogImportResult } from '@shared/contracts';
import { AlertComponent, CardComponent, LoadingComponent } from '@web/ui';

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const ACCEPTED_EXTENSIONS = ['.log', '.txt'];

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
      this.cdr.markForCheck();
      return;
    }

    if (this.selectedFile.size > MAX_FILE_SIZE) {
      this.errorMessage = 'Arquivo excede 10 MB.';
      this.cdr.markForCheck();
      return;
    }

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
        this.uploaded.emit(result);
        this.cdr.markForCheck();
      },
      error: (error: ApiError) => {
        this.loading = false;
        this.errorMessage = error.message;
        this.cdr.markForCheck();
      },
    });
  }
}

function isAcceptedExtension(fileName: string): boolean {
  const lowerName = fileName.toLowerCase();
  return ACCEPTED_EXTENSIONS.some((extension) => lowerName.endsWith(extension));
}
