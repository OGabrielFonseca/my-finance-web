import { Injectable } from '@angular/core';
import { CrudApiService } from '@shared/crud/api';
import type { Observable } from 'rxjs';

import type { RecurringRule, RecurringRuleFilter, RecurringRuleRequest, RecurringSummary } from './recurring.model';

@Injectable({ providedIn: 'root' })
export class RecurringApiService extends CrudApiService<
  RecurringRule,
  RecurringRuleRequest,
  RecurringRuleRequest,
  RecurringRuleFilter
> {
  protected readonly path = '/recurring-rules';

  summary(): Observable<RecurringSummary> {
    return this.http.get<RecurringSummary>(`${this.url}/summary`);
  }

  /** Para de gerar e exclui os pendentes de hoje em diante. */
  pause(id: string): Observable<RecurringRule> {
    return this.http.post<RecurringRule>(`${this.url}/${id}/pause`, null);
  }

  /** Volta a gerar a partir de hoje (o período pausado não é preenchido). */
  resume(id: string): Observable<RecurringRule> {
    return this.http.post<RecurringRule>(`${this.url}/${id}/resume`, null);
  }
}
