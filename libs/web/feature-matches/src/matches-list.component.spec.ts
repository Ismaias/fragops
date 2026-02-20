import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { MatchesListComponent } from './matches-list.component';
import { FragOpsApiService } from '@web/data-access-api';

describe('MatchesListComponent', () => {
  const apiSpy = {
    listMatches: jest.fn(),
  };

  const response = {
    items: [
      {
        matchId: '100',
        players: 2,
        startedAt: '2025-01-01T10:00:00.000Z',
        endedAt: '2025-01-01T10:05:00.000Z',
        status: 'valid' as const,
      },
    ],
    page: 1,
    limit: 20,
    total: 1,
  };

  beforeEach(async () => {
    apiSpy.listMatches.mockReset();
    apiSpy.listMatches.mockReturnValue(of(response));

    await TestBed.configureTestingModule({
      imports: [MatchesListComponent],
      providers: [{ provide: FragOpsApiService, useValue: apiSpy }],
    }).compileComponents();
  });

  it('loads first page without status filter by default', () => {
    const fixture = TestBed.createComponent(MatchesListComponent);
    fixture.detectChanges();

    expect(apiSpy.listMatches).toHaveBeenCalledWith({
      page: 1,
      limit: 20,
    });
  });

  it('applies filters and resets page to 1', () => {
    const fixture = TestBed.createComponent(MatchesListComponent);
    const component = fixture.componentInstance;

    fixture.detectChanges();
    component.query.page = 3;
    component.query.matchId = '100';
    component.query.status = 'invalid';

    component.applyFilters();

    expect(component.query.page).toBe(1);
    expect(apiSpy.listMatches).toHaveBeenLastCalledWith({
      page: 1,
      limit: 20,
      status: 'invalid',
      matchId: '100',
    });
  });

  it('emits selected match', () => {
    const fixture = TestBed.createComponent(MatchesListComponent);
    const component = fixture.componentInstance;
    const emitSpy = jest.spyOn(component.matchSelected, 'emit');

    fixture.detectChanges();
    component.selectMatch(response.items[0]);

    expect(emitSpy).toHaveBeenCalledWith(response.items[0]);
  });
});
