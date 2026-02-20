import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { MatchSummary } from '@shared/contracts';
import { MatchesListComponent } from '@web/feature-matches';
import { MatchRankingComponent } from '@web/feature-ranking';
import { UploadWidgetComponent } from '@web/feature-upload';

@Component({
  selector: 'app-dashboard-page',
  standalone: true,
  imports: [
    CommonModule,
    UploadWidgetComponent,
    MatchesListComponent,
    MatchRankingComponent,
  ],
  templateUrl: './dashboard-page.component.html',
  styleUrl: './dashboard-page.component.scss',
})
export class DashboardPageComponent {
  selectedMatch: MatchSummary | null = null;
  reloadToken = 0;

  onUploadCompleted(): void {
    this.reloadToken += 1;
  }

  onMatchSelected(match: MatchSummary | null): void {
    this.selectedMatch = match;
  }
}
