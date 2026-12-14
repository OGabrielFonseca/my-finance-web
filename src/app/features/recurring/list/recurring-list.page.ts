import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FilterBarComponent } from '@shared/crud/filter';
import type { FilterField } from '@shared/crud/filter';
import { injectCrudList } from '@shared/crud/list';
import { CrudActionsService, CrudPageComponent } from '@shared/crud/page';
import type { ColumnDef, RowActionDef, RowActionEvent } from '@shared/crud/table';
import { CellDirective, DELETE_ACTION, DataTableComponent, EDIT_ACTION } from '@shared/crud/table';
import { EnumLabelPipe } from '@shared/i18n/enum-labels';
import { CategoryChipComponent, EntityAvatarComponent, MoneyComponent, StatCardComponent } from '@shared/ui';
import { Tag } from 'primeng/tag';

import { RecurringApiService } from '../data/recurring-api.service';
import type { RecurringRule, RecurringRuleFilter, RecurringSummary, RuleStatus } from '../data/recurring.model';
import { frequencyText } from '../data/recurring.model';
import { RecurringFormComponent } from '../form/recurring-form.component';

const PAUSE_ACTION = { id: 'pause', label: 'Pausar', icon: 'pi pi-pause' } as const;
const RESUME_ACTION = { id: 'resume', label: 'Retomar', icon: 'pi pi-play' } as const;
const STATUS_SEVERITY: Record<RuleStatus, 'success' | 'warn' | 'secondary'> = {
  ACTIVE: 'success',
  PAUSED: 'warn',
  ENDED: 'secondary',
};

/** Regras de lançamento recorrente, com o total mensal comprometido no topo. */
@Component({
  selector: 'app-recurring-list-page',
  imports: [
    CategoryChipComponent,
    CellDirective,
    CrudPageComponent,
    DataTableComponent,
    DatePipe,
    EntityAvatarComponent,
    EnumLabelPipe,
    FilterBarComponent,
    MoneyComponent,
    StatCardComponent,
    Tag,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './recurring-list.page.html',
})
export class RecurringListPage {
  private readonly api = inject(RecurringApiService);
  private readonly crud = inject(CrudActionsService);

  protected readonly summary = signal<RecurringSummary | null>(null);

  protected readonly list = injectCrudList(this.api, { sort: { field: 'description', direction: 'asc' } });

  protected readonly filters: FilterField[] = [
    { key: 'search', type: 'text', label: 'Buscar' },
    { key: 'type', type: 'enum', label: 'Tipo', enumKey: 'categoryType', options: ['EXPENSE', 'INCOME'] },
    { key: 'active', type: 'enum', label: 'Situação', enumKey: 'activeFilter', options: ['true', 'false'] },
  ];

  protected readonly columns: ColumnDef<RecurringRule>[] = [
    { field: 'description', header: 'Descrição' },
    { field: 'amount', header: 'Valor', align: 'right' },
    { field: 'frequency', key: 'frequency', header: 'Frequência', sortField: false },
    { field: 'account', key: 'where', header: 'Conta ou cartão', sortField: false, hideOnMobile: true },
    { field: 'category', key: 'category', header: 'Categoria', sortField: false, hideOnMobile: true },
    { field: 'nextOccurrence', key: 'next', header: 'Próxima', sortField: false },
    { field: 'status', key: 'status', header: 'Situação', sortField: false },
  ];

  protected readonly actions: RowActionDef<RecurringRule>[] = [
    EDIT_ACTION,
    { ...PAUSE_ACTION, visible: (rule) => rule.active },
    { ...RESUME_ACTION, visible: (rule) => !rule.active },
    DELETE_ACTION,
  ];

  protected readonly frequencyText = frequencyText;
  protected severityOf(status: RuleStatus): 'success' | 'warn' | 'secondary' {
    return STATUS_SEVERITY[status];
  }

  constructor() {
    this.loadSummary();
  }

  protected onFilter(filter: Partial<RecurringRuleFilter>): void {
    this.list.setFilter(filter);
  }

  protected openForm(rule?: RecurringRule): void {
    const header = rule ? 'Editar recorrência' : 'Nova recorrência';
    this.crud.openForm(RecurringFormComponent, header, { rule }).subscribe((saved) => {
      if (saved) this.refresh();
    });
  }

  protected onAction({ id, row }: RowActionEvent<RecurringRule>): void {
    if (id === EDIT_ACTION.id) this.openForm(row);
    if (id === PAUSE_ACTION.id) {
      this.crud
        .run(
          () => this.api.pause(row.id),
          'Recorrência pausada. Os lançamentos pendentes a partir de hoje foram removidos.',
        )
        .subscribe(() => this.refresh());
    }
    if (id === RESUME_ACTION.id) {
      this.crud.run(() => this.api.resume(row.id), 'Recorrência retomada.').subscribe(() => this.refresh());
    }
    if (id === DELETE_ACTION.id) {
      this.crud
        .confirmAndRun('deleteRecurring', row.description, () => this.api.delete(row.id))
        .subscribe(() => this.refresh());
    }
  }

  private refresh(): void {
    this.list.reload();
    this.loadSummary();
  }

  private loadSummary(): void {
    this.api.summary().subscribe((summary) => this.summary.set(summary));
  }
}
