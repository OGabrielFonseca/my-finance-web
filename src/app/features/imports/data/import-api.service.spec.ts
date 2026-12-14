import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '@env/environment';

import { ImportApiService } from './import-api.service';

describe('ImportApiService', () => {
  let api: ImportApiService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    api = TestBed.inject(ImportApiService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('usa a fila unificada', () => {
    api.count().subscribe();
    http.expectOne(`${environment.apiUrl}/imports/count`).flush({ pending: 0 });
  });

  it('envia o arquivo em multipart com o destino', () => {
    const file = new File(['<OFX>'], 'extrato.ofx');
    api.importFile(file, 'acc-1').subscribe();

    const request = http.expectOne((req) => req.url === `${environment.apiUrl}/imports/files`);
    expect(request.request.method).toBe('POST');
    expect(request.request.params.get('targetId')).toBe('acc-1');
    expect((request.request.body as FormData).get('file')).toBeInstanceOf(File);
    request.flush({ created: 1, alreadyImported: 0, skipped: 0 });
  });

  it('a prévia não manda destino', () => {
    api.previewFile(new File(['<OFX>'], 'extrato.ofx')).subscribe();

    const request = http.expectOne(`${environment.apiUrl}/imports/files/preview`);
    expect(request.request.params.keys()).toEqual([]);
    request.flush({});
  });
});
