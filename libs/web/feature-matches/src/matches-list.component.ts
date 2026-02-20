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
import {
  ApiError,
  MatchStatus,
  MatchSummary,
  MatchesListResponse,
  MatchesQuery,
} from '@shared/contracts';
import { formatDateTime } from '@shared/utils';
import {
  AlertComponent,
  CardComponent,
  EmptyStateComponent,
  LoadingComponent,
} from '@web/ui';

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
    limit: 10,
  };

  response: MatchesListResponse = {
    items: [],
    page: 1,
    limit: 10,
    total: 0,
  };

  selectedMatchId: string | null = null;
  loading = false;
  errorMessage = '';
  private retryTimeoutId: ReturnType<typeof setTimeout> | null = null;
  private readonly retryDelayMs = 5000;
  private searchTimeoutId: ReturnType<typeof setTimeout> | null = null;
  private readonly searchDebounceMs = 300;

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
    this.clearSearchTimeout();
  }

  onMatchIdInputChange(): void {
    this.query.page = 1;
    this.clearSearchTimeout();
    this.searchTimeoutId = setTimeout(
      () => this.fetchMatches(),
      this.searchDebounceMs,
    );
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

  goToPage(page: number): void {
    if (page === this.query.page) {
      return;
    }

    if (page < 1 || page > this.totalPages) {
      return;
    }

    this.query.page = page;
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

  get totalPages(): number {
    const pages = Math.ceil(this.response.total / this.response.limit);
    return pages > 0 ? pages : 1;
  }

  get visiblePages(): number[] {
    if (this.totalPages <= 1) {
      return [1];
    }

    const windowSize = 5;
    let start = Math.max(1, this.query.page - 2);
    let end = Math.min(this.totalPages, start + windowSize - 1);

    if (end - start < windowSize - 1) {
      start = Math.max(1, end - windowSize + 1);
    }

    return Array.from({ length: end - start + 1 }, (_, index) => start + index);
  }

  isSelectedPage(page: number): boolean {
    return page === this.query.page;
  }

  statusLabel(status: MatchStatus): string {
    return status === 'valid' ? 'Válida' : 'Inválida';
  }

  private fetchMatches(): void {
    this.clearRetryTimeout();
    this.clearSearchTimeout();
    this.loading = true;
    this.errorMessage = '';
    this.cdr.markForCheck();

    this.api.listMatches(this.query).subscribe({
      next: (response) => {
        this.loading = false;
        this.response = {
          ...response,
          items: this.sortByStartedAtDesc(response.items),
        };
        this.query.page = response.page;

        if (this.selectedMatchId) {
          const selected = response.items.find(
            (item) => item.matchId === this.selectedMatchId,
          );

          if (selected) {
            this.matchSelected.emit(selected);
            this.cdr.markForCheck();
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
        this.retryTimeoutId = setTimeout(
          () => this.fetchMatches(),
          this.retryDelayMs,
        );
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

  private clearSearchTimeout(): void {
    if (this.searchTimeoutId) {
      clearTimeout(this.searchTimeoutId);
      this.searchTimeoutId = null;
    }
  }

  private sortByStartedAtDesc(items: MatchSummary[]): MatchSummary[] {
    return [...items].sort((left, right) => {
      if (left.startedAt === right.startedAt) {
        return right.matchId.localeCompare(left.matchId);
      }

      return right.startedAt.localeCompare(left.startedAt);
    });
  }
}
