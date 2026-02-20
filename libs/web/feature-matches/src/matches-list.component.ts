import { CommonModule } from '@angular/common';
import {
  ChangeDetectorRef,
  Component,
  EventEmitter,
  Input,
  OnChanges,
  OnDestroy,
  OnInit,
  Output,
  SimpleChanges,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { FragOpsApiService } from '@web/data-access-api';
import { ApiError, MatchSummary, MatchesListResponse, MatchesQuery } from '@shared/contracts';
import { formatDateTime } from '@shared/utils';
import { AlertComponent, CardComponent, EmptyStateComponent, LoadingComponent } from '@web/ui';

@Component({
  selector: 'web-feature-matches-list',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    CardComponent,
    AlertComponent,
    EmptyStateComponent,
    LoadingComponent,
  ],
  templateUrl: './matches-list.component.html',
  styleUrl: './matches-list.component.scss',
})
export class MatchesListComponent implements OnInit, OnChanges, OnDestroy {
  @Input() reloadToken = 0;
  @Output() matchSelected = new EventEmitter<MatchSummary | null>();

  query: MatchesQuery = {
    page: 1,
    limit: 20,
  };

  response: MatchesListResponse = {
    items: [],
    page: 1,
    limit: 20,
    total: 0,
  };

  selectedMatchId: string | null = null;
  loading = false;
  errorMessage = '';
  private retryTimeoutId: ReturnType<typeof setTimeout> | null = null;
  private readonly retryDelayMs = 5000;

  constructor(
    private readonly api: FragOpsApiService,
    private readonly cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.fetchMatches();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['reloadToken'] && !changes['reloadToken'].firstChange) {
      this.fetchMatches();
    }
  }

  ngOnDestroy(): void {
    this.clearRetryTimeout();
  }

  applyFilters(): void {
    this.query.page = 1;
    this.fetchMatches();
  }

  goToPreviousPage(): void {
    if (this.query.page <= 1) {
      return;
    }

    this.query.page -= 1;
    this.fetchMatches();
  }

  goToNextPage(): void {
    if (!this.hasNextPage) {
      return;
    }

    this.query.page += 1;
    this.fetchMatches();
  }

  onLimitChange(): void {
    this.query.page = 1;
    this.fetchMatches();
  }

  selectMatch(match: MatchSummary): void {
    this.selectedMatchId = match.matchId;
    this.matchSelected.emit(match);
  }

  formatDate(value: string): string {
    return formatDateTime(value);
  }

  get hasNextPage(): boolean {
    return this.response.page * this.response.limit < this.response.total;
  }

  private fetchMatches(): void {
    this.clearRetryTimeout();
    this.loading = true;
    this.errorMessage = '';
    this.cdr.markForCheck();

    this.api.listMatches(this.query).subscribe({
      next: (response) => {
        this.loading = false;
        this.response = response;

        if (this.selectedMatchId) {
          const selected = response.items.find((item) => item.matchId === this.selectedMatchId);

          if (selected) {
            this.matchSelected.emit(selected);
            return;
          }

          this.selectedMatchId = null;
          this.matchSelected.emit(null);
        }

        this.cdr.markForCheck();
      },
      error: (error: ApiError) => {
        this.loading = false;
        this.errorMessage = error.message;
        this.retryTimeoutId = setTimeout(() => this.fetchMatches(), this.retryDelayMs);
        this.cdr.markForCheck();
      },
    });
  }

  private clearRetryTimeout(): void {
    if (this.retryTimeoutId) {
      clearTimeout(this.retryTimeoutId);
      this.retryTimeoutId = null;
    }
  }
}
