import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { environment } from '@env/environment';
import type { Account } from '@features/accounts';
import { AccountApiService } from '@features/accounts';
import type { Transaction } from '@features/transactions';
import { TransactionApiService } from '@features/transactions';
import type { YearMonth } from '@shared/data';
import type { Observable } from 'rxjs';
import { forkJoin, map, of, switchMap } from 'rxjs';

import type { AccountWithBalance, DashboardSummary, ExpensesByCategory } from './dashboard.model';

/** Quantas contas e lançamentos o dashboard mostra. */
export const DASHBOARD_ACCOUNTS = 6;
export const DASHBOARD_RECENT = 5;

/** Não é CRUD: service simples, sem herdar CrudApiService. Contas e lançamentos reusam os services das features. */
@Injectable({ providedIn: 'root' })
export class DashboardApiService {
  private readonly http = inject(HttpClient);
  private readonly accounts = inject(AccountApiService);
  private readonly transactions = inject(TransactionApiService);
  private readonly url = `${environment.apiUrl}/dashboard`;

  summary(month: YearMonth): Observable<DashboardSummary> {
    return this.http.get<DashboardSummary>(`${this.url}/summary`, { params: { month } });
  }

  expensesByCategory(month: YearMonth): Observable<ExpensesByCategory> {
    return this.http.get<ExpensesByCategory>(`${this.url}/expenses-by-category`, { params: { month } });
  }

  /** Contas ativas com o saldo atual (uma chamada de saldo por conta; o dashboard mostra poucas). */
  accountsWithBalance(): Observable<AccountWithBalance[]> {
    return this.accounts
      .list({ archived: false }, { page: 0, size: DASHBOARD_ACCOUNTS, sort: { field: 'name', direction: 'asc' } })
      .pipe(
        switchMap(({ items }) =>
          items.length
            ? forkJoin(
                items.map((account: Account) =>
                  this.accounts.balance(account.id).pipe(map((balance) => ({ account, balance }))),
                ),
              )
            : of([]),
        ),
      );
  }

  /** Últimos lançamentos por data. */
  recentTransactions(): Observable<Transaction[]> {
    return this.transactions
      .list({}, { page: 0, size: DASHBOARD_RECENT, sort: { field: 'transactionDate', direction: 'desc' } })
      .pipe(map((page) => page.items));
  }
}
