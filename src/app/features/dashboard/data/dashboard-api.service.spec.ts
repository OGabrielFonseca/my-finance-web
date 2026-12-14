import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '@env/environment';

import type { AccountWithBalance } from './dashboard.model';
import { DASHBOARD_RECENT, DashboardApiService } from './dashboard-api.service';

describe('DashboardApiService', () => {
  let api: DashboardApiService;
  let http: HttpTestingController;
  const page = <T>(items: T[]) => ({ items, page: 0, size: items.length, totalItems: items.length, totalPages: 1 });

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    api = TestBed.inject(DashboardApiService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('junta cada conta ativa ao seu saldo', () => {
    let result: AccountWithBalance[] = [];
    api.accountsWithBalance().subscribe((accounts) => (result = accounts));

    const list = http.expectOne((r) => r.url === `${environment.apiUrl}/accounts`);
    expect(list.request.params.get('archived')).toBe('false');
    list.flush(page([{ id: 'a1', name: 'Nubank' }]));
    http.expectOne(`${environment.apiUrl}/accounts/a1/balance`).flush({ accountId: 'a1', currentBalance: 10 });

    expect(result).toEqual([
      { account: { id: 'a1', name: 'Nubank' }, balance: { accountId: 'a1', currentBalance: 10 } },
    ]);
  });

  it('devolve lista vazia sem contas, sem pedir saldos', () => {
    let result: AccountWithBalance[] | null = null;
    api.accountsWithBalance().subscribe((accounts) => (result = accounts));
    http.expectOne((r) => r.url === `${environment.apiUrl}/accounts`).flush(page([]));
    expect(result).toEqual([]);
  });

  it('busca os últimos lançamentos por data, do mais novo', () => {
    api.recentTransactions().subscribe();
    const req = http.expectOne((r) => r.url === `${environment.apiUrl}/transactions`);
    expect(req.request.params.get('size')).toBe(String(DASHBOARD_RECENT));
    expect(req.request.params.get('sort')).toBe('transactionDate,desc');
    req.flush(page([]));
  });
});
