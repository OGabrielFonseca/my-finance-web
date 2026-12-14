import type { HttpContext } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { CrudApiService } from '@shared/crud/api';
import type { ListSource } from '@shared/crud/api';
import type { PageRequest, PageResponse } from '@shared/data';
import { toHttpParams } from '@shared/data';
import type { Observable } from 'rxjs';

import type { Goal, GoalEntry, GoalFilter, SaveGoalEntryRequest, SaveGoalRequest } from './goal.model';

@Injectable({ providedIn: 'root' })
export class GoalApiService extends CrudApiService<Goal, SaveGoalRequest, SaveGoalRequest, GoalFilter> {
  protected readonly path = '/goals';

  /** PATCH /{id}/unarchive → 204. */
  unarchive(id: string): Observable<null> {
    return this.http.patch<null>(`${this.url}/${id}/unarchive`, null);
  }

  listEntries(goalId: string, page: PageRequest): Observable<PageResponse<GoalEntry>> {
    return this.http.get<PageResponse<GoalEntry>>(`${this.url}/${goalId}/entries`, { params: toHttpParams({}, page) });
  }

  createEntry(goalId: string, body: SaveGoalEntryRequest, context?: HttpContext): Observable<GoalEntry> {
    return this.http.post<GoalEntry>(`${this.url}/${goalId}/entries`, body, { context });
  }

  updateEntry(
    goalId: string,
    entryId: string,
    body: SaveGoalEntryRequest,
    context?: HttpContext,
  ): Observable<GoalEntry> {
    return this.http.put<GoalEntry>(`${this.url}/${goalId}/entries/${entryId}`, body, { context });
  }

  deleteEntry(goalId: string, entryId: string): Observable<null> {
    return this.http.delete<null>(`${this.url}/${goalId}/entries/${entryId}`);
  }

  /** Fonte da listagem de movimentações de uma meta (para o injectCrudList). */
  entriesOf(goalId: string): ListSource<GoalEntry, object> {
    return { list: (_filter, page) => this.listEntries(goalId, page) };
  }
}
