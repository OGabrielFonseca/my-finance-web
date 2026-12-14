import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { injectCrudList } from '@shared/crud/list';
import { CrudActionsService } from '@shared/crud/page';
import type { ColumnDef, RowActionDef, RowActionEvent } from '@shared/crud/table';
import { CellDirective, DELETE_ACTION, DataTableComponent, EDIT_ACTION } from '@shared/crud/table';
import { MoneyComponent } from '@shared/ui';
import { DynamicDialogConfig } from 'primeng/dynamicdialog';

import { GoalApiService } from '../data/goal-api.service';
import type { Goal, GoalEntry } from '../data/goal.model';
import { GoalEntryFormComponent } from '../entry-form/goal-entry-form.component';

export interface GoalHistoryData {
  goal: Goal;
}

/** Histórico de aportes e retiradas de uma meta. A página recarrega os cards quando o diálogo fecha. */
@Component({
  selector: 'app-goal-history',
  imports: [CellDirective, DataTableComponent, MoneyComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-data-table
      [columns]="columns"
      [list]="list"
      [actions]="actions"
      emptyMessage="Nenhuma movimentação ainda."
      (action)="onAction($event)"
    >
      <ng-template appCell="amount" let-row>
        <app-money [amount]="row.amount" [kind]="row.type === 'DEPOSIT' ? 'INCOME' : 'EXPENSE'" />
      </ng-template>
      <ng-template appCell="type" let-row>
        {{ row.type === 'DEPOSIT' ? 'Aporte' : 'Retirada' }}
      </ng-template>
    </app-data-table>
  `,
})
export class GoalHistoryComponent {
  private readonly api = inject(GoalApiService);
  private readonly crud = inject(CrudActionsService);
  protected readonly goal = (inject(DynamicDialogConfig).data as GoalHistoryData).goal;

  protected readonly list = injectCrudList(this.api.entriesOf(this.goal.id), {
    sort: { field: 'date', direction: 'desc' },
    size: 10,
  });

  protected readonly columns: ColumnDef<GoalEntry>[] = [
    { field: 'date', header: 'Data', type: 'date', sortField: false },
    { field: 'type', header: 'Tipo', sortField: false, hideOnMobile: true },
    { field: 'description', header: 'Descrição', sortField: false },
    { field: 'amount', header: 'Valor', align: 'right', sortField: false },
  ];

  /** Meta arquivada não aceita mudanças nas movimentações. */
  protected readonly actions: RowActionDef<GoalEntry>[] = this.goal.archived ? [] : [EDIT_ACTION, DELETE_ACTION];

  protected onAction({ id, row }: RowActionEvent<GoalEntry>): void {
    if (id === EDIT_ACTION.id) {
      this.crud
        .openForm(GoalEntryFormComponent, 'Editar movimentação', { goal: this.goal, entry: row })
        .subscribe((saved) => {
          if (saved) this.list.reload();
        });
    }
    if (id === DELETE_ACTION.id) {
      const label = `${row.type === 'DEPOSIT' ? 'Aporte' : 'Retirada'} de ${row.date.split('-').reverse().join('/')}`;
      this.crud
        .confirmAndRun('delete', label, () => this.api.deleteEntry(this.goal.id, row.id))
        .subscribe(() => this.list.reload());
    }
  }
}
