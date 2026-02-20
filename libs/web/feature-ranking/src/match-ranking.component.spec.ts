import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { MatchRankingComponent } from './match-ranking.component';
import { FragOpsApiService } from '@web/data-access-api';

describe('MatchRankingComponent', () => {
  const apiSpy = {
    getMatchRanking: jest.fn(),
  };

  beforeEach(async () => {
    apiSpy.getMatchRanking.mockReset();

    await TestBed.configureTestingModule({
      imports: [MatchRankingComponent],
      providers: [{ provide: FragOpsApiService, useValue: apiSpy }],
    }).compileComponents();
  });

  it('does not request ranking for invalid match', () => {
    const fixture = TestBed.createComponent(MatchRankingComponent);
    const component = fixture.componentInstance;

    component.selectedMatch = {
      matchId: '300',
      players: 21,
      startedAt: '2025-01-01T10:00:00.000Z',
      endedAt: '2025-01-01T10:05:00.000Z',
      status: 'invalid',
    };

    component.ngOnChanges({
      selectedMatch: {
        previousValue: null,
        currentValue: component.selectedMatch,
        firstChange: true,
        isFirstChange: () => true,
      },
    });

    expect(apiSpy.getMatchRanking).not.toHaveBeenCalled();
    expect(component.warningMessage).toContain('Partida inválida');
  });

  it('loads ranking for valid match', () => {
    apiSpy.getMatchRanking.mockReturnValue(
      of({
        matchId: '100',
        players: [
          { nickname: 'Alpha', frags: 2, deaths: 1, score: 2, position: 1 },
        ],
      }),
    );

    const fixture = TestBed.createComponent(MatchRankingComponent);
    const component = fixture.componentInstance;

    component.selectedMatch = {
      matchId: '100',
      players: 2,
      startedAt: '2025-01-01T10:00:00.000Z',
      endedAt: '2025-01-01T10:05:00.000Z',
      status: 'valid',
    };

    component.ngOnChanges({
      selectedMatch: {
        previousValue: null,
        currentValue: component.selectedMatch,
        firstChange: true,
        isFirstChange: () => true,
      },
    });

    expect(apiSpy.getMatchRanking).toHaveBeenCalledWith('100');
    expect(component.ranking?.matchId).toBe('100');
  });

  it('reloads ranking when reload token changes and a match is selected', () => {
    apiSpy.getMatchRanking.mockReturnValue(
      of({
        matchId: '100',
        players: [
          { nickname: 'Alpha', frags: 2, deaths: 1, score: 2, position: 1 },
        ],
      }),
    );

    const fixture = TestBed.createComponent(MatchRankingComponent);
    const component = fixture.componentInstance;

    component.selectedMatch = {
      matchId: '100',
      players: 2,
      startedAt: '2025-01-01T10:00:00.000Z',
      endedAt: '2025-01-01T10:05:00.000Z',
      status: 'valid',
    };

    component.ngOnChanges({
      selectedMatch: {
        previousValue: null,
        currentValue: component.selectedMatch,
        firstChange: true,
        isFirstChange: () => true,
      },
    });

    component.reloadToken = 1;
    component.ngOnChanges({
      reloadToken: {
        previousValue: 0,
        currentValue: 1,
        firstChange: false,
        isFirstChange: () => false,
      },
    });

    expect(apiSpy.getMatchRanking).toHaveBeenCalledTimes(2);
  });

  it('formats KID with two decimal places', () => {
    const fixture = TestBed.createComponent(MatchRankingComponent);
    const component = fixture.componentInstance;

    const value = component.formatKid({
      nickname: 'Alpha',
      frags: 5,
      deaths: 2,
      score: 5,
      position: 1,
    });

    expect(value).toBe('2,50');
  });
});
