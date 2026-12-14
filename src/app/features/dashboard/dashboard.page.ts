import { CurrencyPipe, DatePipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthStoreService } from '@core/auth/auth-store.service';
import { ThemeService } from '@core/theme/theme.service';
import type { Account } from '@features/accounts';
import { ACCOUNT_TYPE_ICONS } from '@features/accounts';
import { GoalsSummaryComponent } from '@features/goals';
import type { Transaction } from '@features/transactions';
import { toLocalDate, toYearMonth } from '@shared/data';
import { ChartComponent } from '@shared/ui/chart';
import { EnumLabelPipe } from '@shared/i18n/enum-labels';
import { InstitutionCatalogService } from '@shared/institutions';
import {
  CardComponent,
  CategoryChipComponent,
  EmptyStateComponent,
  EntityAvatarComponent,
  MoneyComponent,
  StatCardComponent,
} from '@shared/ui';
import type { EChartsCoreOption } from 'echarts/core';
import { Button, ButtonDirective, ButtonIcon, ButtonLabel } from 'primeng/button';
import { DatePicker } from 'primeng/datepicker';
import { Skeleton } from 'primeng/skeleton';
import { finalize, forkJoin } from 'rxjs';

import { DashboardApiService } from './data/dashboard-api.service';
import type { AccountWithBalance, DashboardSummary, ExpensesByCategory } from './data/dashboard.model';

const firstOfMonth = (date: Date) => new Date(date.getFullYear(), date.getMonth(), 1);

@Component({
  selector: 'app-dashboard-page',
  imports: [
    CurrencyPipe,
    DatePipe,
    DecimalPipe,
    EnumLabelPipe,
    FormsModule,
    RouterLink,
    CardComponent,
    CategoryChipComponent,
    ChartComponent,
    EmptyStateComponent,
    EntityAvatarComponent,
    GoalsSummaryComponent,
    MoneyComponent,
    StatCardComponent,
    Button,
    ButtonDirective,
    ButtonIcon,
    ButtonLabel,
    DatePicker,
    Skeleton,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './dashboard.page.html',
})
export class DashboardPage {
  private readonly api = inject(DashboardApiService);
  private readonly auth = inject(AuthStoreService);
  private readonly institutions = inject(InstitutionCatalogService);
  protected readonly theme = inject(ThemeService);
  protected readonly typeIcons = ACCOUNT_TYPE_ICONS;

  protected readonly month = signal(firstOfMonth(new Date()));
  protected readonly summary = signal<DashboardSummary | null>(null);
  protected readonly expenses = signal<ExpensesByCategory | null>(null);
  protected readonly loading = signal(false);
  protected readonly accounts = signal<AccountWithBalance[] | null>(null);
  protected readonly recent = signal<Transaction[] | null>(null);

  protected readonly firstName = computed(() => this.auth.user()?.name?.trim().split(/\s+/)[0] ?? null);

  /** Quanto da receita sobrou no mês ("36% da receita guardada"); só quando houve receita e sobra. */
  protected readonly savingsNote = computed(() => {
    const summary = this.summary();
    if (!summary || summary.income <= 0 || summary.result <= 0) return null;
    return `${Math.round((summary.result / summary.income) * 100)}% da receita guardada`;
  });

  /** Link para o extrato filtrado pelo mês exibido. */
  protected readonly monthFilter = computed(() => {
    const month = this.month();
    return {
      from: toLocalDate(month),
      to: toLocalDate(new Date(month.getFullYear(), month.getMonth() + 1, 0)),
    };
  });

  protected readonly chartOptions = computed<EChartsCoreOption>(() => ({
    tooltip: { trigger: 'item' },
    series: [
      {
        type: 'pie',
        radius: ['62%', '90%'],
        padAngle: 2,
        itemStyle: { borderRadius: 4 },
        label: { show: false },
        data: (this.expenses()?.categories ?? []).map((c) => ({
          name: c.name,
          value: c.amount,
          itemStyle: c.color ? { color: c.color } : undefined,
        })),
      },
    ],
  }));

  constructor() {
    this.api.accountsWithBalance().subscribe((accounts) => this.accounts.set(accounts));
    this.api.recentTransactions().subscribe((transactions) => this.recent.set(transactions));
    effect((onCleanup) => {
      const month = toYearMonth(this.month());
      this.loading.set(true);
      const subscription = forkJoin({
        summary: this.api.summary(month),
        expenses: this.api.expensesByCategory(month),
      })
        .pipe(finalize(() => this.loading.set(false)))
        .subscribe(({ summary, expenses }) => {
          this.summary.set(summary);
          this.expenses.set(expenses);
        });
      onCleanup(() => subscription.unsubscribe());
    });
  }

  /** " · Nubank" quando a instituição é diferente do nome da conta. */
  protected institutionSuffix(account: Account): string {
    const institution = account.institution?.trim();
    return institution && institution !== account.name ? ` · ${institution}` : '';
  }

  /** Logo do banco pela instituição (ou, sem ela, pelo nome da conta). */
  protected logoFor(account: Account): string | null {
    return this.institutions.logoFor(account.institution) ?? this.institutions.logoFor(account.name);
  }

  protected shiftMonth(delta: number): void {
    this.month.update((date) => new Date(date.getFullYear(), date.getMonth() + delta, 1));
  }

  protected selectMonth(date: Date | null): void {
    if (date) this.month.set(firstOfMonth(date));
  }
}
