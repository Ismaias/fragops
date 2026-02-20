import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { FragOpsApiService } from './fragops-api.service';

describe('FragOpsApiService', () => {
  let service: FragOpsApiService;
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        FragOpsApiService,
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });

    service = TestBed.inject(FragOpsApiService);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
  });

  it('uploads log file with multipart payload', () => {
    const file = new File(['content'], 'sample.log', { type: 'text/plain' });

    service.uploadLog(file).subscribe((response) => {
      expect(response.matchesProcessed).toBe(2);
    });

    const request = httpTesting.expectOne('/api/v1/logs/import');
    expect(request.request.method).toBe('POST');
    expect(request.request.body instanceof FormData).toBe(true);
    request.flush({
      importId: 'id-1',
      status: 'processed',
      matchesProcessed: 2,
    });
  });

  it('maps query params when listing matches', () => {
    service
      .listMatches({
        page: 1,
        limit: 20,
        matchId: '100',
      })
      .subscribe();

    const request = httpTesting.expectOne(
      (req) => req.url === '/api/v1/matches',
    );

    expect(request.request.params.get('page')).toBe('1');
    expect(request.request.params.get('limit')).toBe('20');
    expect(request.request.params.get('matchId')).toBe('100');
    expect(request.request.params.has('status')).toBe(false);
    request.flush({ items: [], page: 1, limit: 20, total: 0 });
  });

  it('includes status query param when status filter is provided', () => {
    service
      .listMatches({
        page: 1,
        limit: 20,
        status: 'invalid',
      })
      .subscribe();

    const request = httpTesting.expectOne(
      '/api/v1/matches?page=1&limit=20&status=invalid',
    );
    expect(request.request.method).toBe('GET');
    request.flush({ items: [], page: 1, limit: 20, total: 0 });
  });

  it('lists import history with limit query param', () => {
    service.listImportHistory(5).subscribe((response) => {
      expect(response).toHaveLength(1);
      expect(response[0].id).toBe('imp-1');
    });

    const request = httpTesting.expectOne(
      '/api/v1/logs/imports/history?limit=5',
    );
    expect(request.request.method).toBe('GET');
    request.flush([
      {
        id: 'imp-1',
        fileName: 'valid.log',
        status: 'processed',
        requestedAt: new Date().toISOString(),
      },
    ]);
  });

  it('normalizes ranking API error responses', () => {
    let capturedMessage = '';

    service.getMatchRanking('999').subscribe({
      error: (error) => {
        capturedMessage = error.message;
      },
    });

    const request = httpTesting.expectOne('/api/v1/matches/999/ranking');
    request.flush(
      { message: 'Match not found.' },
      { status: 404, statusText: 'Not Found' },
    );

    expect(capturedMessage).toBe('Match not found.');
  });
});
