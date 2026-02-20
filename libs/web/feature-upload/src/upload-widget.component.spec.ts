import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { FragOpsApiService } from '@web/data-access-api';
import { UploadWidgetComponent } from './upload-widget.component';

describe('UploadWidgetComponent', () => {
  const apiSpy = {
    uploadLog: jest.fn(),
    listImportHistory: jest.fn(),
  };

  beforeEach(async () => {
    apiSpy.uploadLog.mockReset();
    apiSpy.listImportHistory.mockReset();
    apiSpy.listImportHistory.mockReturnValue(of([]));

    await TestBed.configureTestingModule({
      imports: [UploadWidgetComponent],
      providers: [{ provide: FragOpsApiService, useValue: apiSpy }],
    }).compileComponents();
  });

  it('loads import history on init', () => {
    const fixture = TestBed.createComponent(UploadWidgetComponent);
    const component = fixture.componentInstance;

    apiSpy.listImportHistory.mockReturnValue(
      of([
        {
          id: 'imp-1',
          fileName: 'valid.log',
          status: 'processed',
          requestedAt: new Date().toISOString(),
        },
      ]),
    );

    component.ngOnInit();

    expect(apiSpy.listImportHistory).toHaveBeenCalledWith(5);
    expect(component.historyItems).toHaveLength(1);
  });

  it('blocks invalid extension before calling API', () => {
    const fixture = TestBed.createComponent(UploadWidgetComponent);
    const component = fixture.componentInstance;

    component.selectedFile = new File(['data'], 'sample.csv', {
      type: 'text/csv',
    });
    component.submit();

    expect(apiSpy.uploadLog).not.toHaveBeenCalled();
    expect(component.errorMessage).toContain('Formato inválido');
  });

  it('blocks files larger than 10MB', () => {
    const fixture = TestBed.createComponent(UploadWidgetComponent);
    const component = fixture.componentInstance;

    const payload = new Uint8Array(10 * 1024 * 1024 + 1);
    component.selectedFile = new File([payload], 'large.log', {
      type: 'text/plain',
    });
    component.submit();

    expect(apiSpy.uploadLog).not.toHaveBeenCalled();
    expect(component.errorMessage).toContain('10 MB');
  });

  it('emits uploaded result and reloads history on successful import', () => {
    const fixture = TestBed.createComponent(UploadWidgetComponent);
    const component = fixture.componentInstance;
    const emitSpy = jest.spyOn(component.uploaded, 'emit');

    apiSpy.uploadLog.mockReturnValue(
      of({
        importId: 'id-1',
        status: 'processed',
        matchesProcessed: 2,
      }),
    );
    apiSpy.listImportHistory.mockReturnValue(
      of([
        {
          id: 'imp-1',
          fileName: 'valid.log',
          status: 'processed',
          requestedAt: new Date().toISOString(),
        },
      ]),
    );

    component.selectedFile = new File(['ok'], 'valid.log', {
      type: 'text/plain',
    });
    component.submit();

    expect(emitSpy).toHaveBeenCalledTimes(1);
    expect(apiSpy.listImportHistory).toHaveBeenCalledWith(5);
    expect(component.historyItems[0].status).toBe('processed');
  });

  it('shows API message and reloads history on upload failure', () => {
    const fixture = TestBed.createComponent(UploadWidgetComponent);
    const component = fixture.componentInstance;

    apiSpy.uploadLog.mockReturnValue(
      throwError(() => ({
        status: 413,
        message: 'File exceeds the 10 MB limit.',
      })),
    );

    component.selectedFile = new File(['ok'], 'valid.log', {
      type: 'text/plain',
    });
    component.submit();

    expect(component.errorMessage).toBe('File exceeds the 10 MB limit.');
    expect(apiSpy.listImportHistory).toHaveBeenCalledWith(5);
  });
});
