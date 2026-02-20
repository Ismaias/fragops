import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { UploadWidgetComponent } from './upload-widget.component';
import { FragOpsApiService } from '@web/data-access-api';

describe('UploadWidgetComponent', () => {
  const apiSpy = {
    uploadLog: jest.fn(),
  };

  beforeEach(async () => {
    apiSpy.uploadLog.mockReset();

    await TestBed.configureTestingModule({
      imports: [UploadWidgetComponent],
      providers: [{ provide: FragOpsApiService, useValue: apiSpy }],
    }).compileComponents();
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

  it('emits uploaded result on successful import', () => {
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

    component.selectedFile = new File(['ok'], 'valid.log', {
      type: 'text/plain',
    });
    component.submit();

    expect(emitSpy).toHaveBeenCalledTimes(1);
  });

  it('shows API message on upload failure', () => {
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
  });

  it('stores import history entries in memory', () => {
    const fixture = TestBed.createComponent(UploadWidgetComponent);
    const component = fixture.componentInstance;

    apiSpy.uploadLog.mockReturnValue(
      of({
        importId: 'id-1',
        status: 'processed',
        matchesProcessed: 1,
      }),
    );

    component.selectedFile = new File(['ok'], 'valid.log', {
      type: 'text/plain',
    });
    component.submit();

    expect(component.historyItems.length).toBe(1);
    expect(component.historyItems[0].status).toBe('success');
  });
});
