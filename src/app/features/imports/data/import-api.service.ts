import type { HttpContext } from '@angular/common/http';
import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { environment } from '@env/environment';
import type { PageRequest, PageResponse } from '@shared/data';
import { toHttpParams } from '@shared/data';
import type { Observable } from 'rxjs';

import type {
  ApproveRequest,
  ApproveResponse,
  FileImportResult,
  FilePreview,
  IgnoreRequest,
  ImportCount,
  ImportFilter,
  ImportItem,
} from './import.model';

/** Endpoints de /imports (fila de revisão). Não estende o CrudApiService: aprovar e ignorar são em lote. */
@Injectable({ providedIn: 'root' })
export class ImportApiService {
  private readonly http = inject(HttpClient);
  /** Fila unificada: itens de todas as origens (Pluggy e arquivos). */
  private readonly url = `${environment.apiUrl}/imports`;

  list(filter: Partial<ImportFilter>, page: PageRequest): Observable<PageResponse<ImportItem>> {
    return this.http.get<PageResponse<ImportItem>>(this.url, { params: toHttpParams(filter, page) });
  }

  count(): Observable<ImportCount> {
    return this.http.get<ImportCount>(`${this.url}/count`);
  }

  /** Tudo ou nada: se um item falhar, nenhum lançamento é criado e o erro aponta o item. */
  approve(body: ApproveRequest): Observable<ApproveResponse> {
    return this.http.post<ApproveResponse>(`${this.url}/approve`, body);
  }

  ignore(body: IgnoreRequest): Observable<unknown> {
    return this.http.post<unknown>(`${this.url}/ignore`, body);
  }

  /** Lê o OFX e mostra o que será importado; não grava nada. */
  previewFile(file: File, context?: HttpContext): Observable<FilePreview> {
    return this.http.post<FilePreview>(`${this.url}/files/preview`, fileForm(file), { context });
  }

  /** Coloca as transações do OFX na fila, na conta (extrato) ou no cartão (fatura) informado. */
  importFile(file: File, targetId: string, context?: HttpContext): Observable<FileImportResult> {
    return this.http.post<FileImportResult>(`${this.url}/files`, fileForm(file), {
      params: { targetId },
      context,
    });
  }
}

function fileForm(file: File): FormData {
  const form = new FormData();
  form.append('file', file, file.name);
  return form;
}
