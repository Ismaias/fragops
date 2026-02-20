import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, Input, OnChanges, SimpleChanges } from '@angular/core';
import { FragOpsApiService } from '@web/data-access-api';
import { ApiError, MatchRankingResponse, MatchSummary } from '@shared/contracts';
import { AlertComponent, CardComponent, EmptyStateComponent, LoadingComponent } from '@web/ui';

@Component({
  selector: 'web-feature-match-ranking',
  standalone: true,
  imports: [CommonModule, CardComponent, AlertComponent, EmptyStateComponent, LoadingComponent],
  templateUrl: './match-ranking.component.html',
  styleUrl: './match-ranking.component.scss',
})
export class MatchRankingComponent implements OnChanges {
  @Input() selectedMatch: MatchSummary | null = null;
  @Input() reloadToken = 0;

  loading = false;
  errorMessage = '';
  warningMessage = '';
  ranking: MatchRankingResponse | null = null;

  constructor(
    private readonly api: FragOpsApiService,
    private readonly cdr: ChangeDetectorRef,
  ) {}

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['selectedMatch'] || changes['reloadToken']) {
      this.loadRanking();
    }
  }

  private loadRanking(): void {
    this.errorMessage = '';
    this.warningMessage = '';
    this.ranking = null;

    if (!this.selectedMatch) {
      this.cdr.markForCheck();
      return;
    }

    if (this.selectedMatch.status === 'invalid') {
      this.warningMessage = 'Partida inválida para ranking.';
      this.cdr.markForCheck();
      return;
    }

    this.loading = true;
    this.cdr.markForCheck();

    this.api.getMatchRanking(this.selectedMatch.matchId).subscribe({
      next: (ranking) => {
        this.loading = false;
        this.ranking = ranking;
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
