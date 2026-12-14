import { EnumLabelPipe } from '@shared/i18n/enum-labels';
import { enumLabel } from '@shared/i18n/enum-labels';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { AccountLookupService, toAccountOptions } from '@features/accounts';
import { AllCategoryLookupService, toCategoryOptions } from '@features/categories';
import { CellDirective } from '@shared/crud/table';
import type { ColumnDef, RowActionDef, RowActionEvent } from '@shared/crud/table';
import { DELETE_ACTION, EDIT_ACTION } from '@shared/crud/table';
import { CrudActionsService } from '@shared/crud/page';
import { injectCrudList } from '@shared/crud/list';
import { CrudPageComponent } from '@shared/crud/page';
import { DataTableComponent } from '@shared/crud/table';
import type { FilterField } from '@shared/crud/filter';
import { FilterBarComponent } from '@shared/crud/filter';
import { toLocalDate } from '@shared/data';
import { CategoryChipComponent, EntityAvatarComponent, MoneyComponent } from '@shared/ui';
import type { MenuItem } from 'primeng/api';
import { Button } from 'primeng/button';
import { Menu } from 'primeng/menu';
import { Tag } from 'primeng/tag';

import { TransactionApiService } from '../data/transaction-api.service';
import type { ReadOnlyReason, Transaction, TransactionFilter } from '../data/transaction.model';
import {
  TRANSACTION_STATUSES,
  TRANSACTION_TYPES,
  isDeletable,
  readOnlyReason,
  toUpdateRequest,
} from '../data/transaction.model';
import type { TransactionFormData } from '../form/transaction-form.component';
import { TransactionFormComponent } from '../form/transaction-form.component';
import { TransferFormComponent } from '../form/transfer-form.component';

const READ_ONLY_LABELS: Record<ReadOnlyReason, string> = {
  card: 'Gerenciado pela fatura do cartão',
  payment: 'Pagamento de fatura: para desfazer, estorne pela fatura do cartão',
  system: 'Gerado pela aplicação: não é editável, mas pode ser excluído',
};
const CLEAR_ACTION = { id: 'clear', label: 'Efetivar', icon: 'pi pi-check' } as const;
const NEW_TITLES: Record<'INCOME' | 'EXPENSE' | 'TRANSFER', string> = {
  INCOME: 'Nova receita',
  EXPENSE: 'Nova despesa',
  TRANSFER: 'Nova transferência',
};

function currentMonth(): Partial<TransactionFilter> {
  const today = new Date();
  return {
    from: toLocalDate(new Date(today.getFullYear(), today.getMonth(), 1)),
    to: toLocalDate(new Date(today.getFullYear(), today.getMonth() + 1, 0)),
  };
}

@Component({
  selector: 'app-transaction-list-page',
  imports: [
    EnumLabelPipe,
    CellDirective,
    CrudPageComponent,
    DataTableComponent,
    FilterBarComponent,
    CategoryChipComponent,
    EntityAvatarComponent,
    MoneyComponent,
    Button,
    Menu,
    Tag,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './transaction-list.page.html',
})
export class TransactionListPage {
  private readonly api = inject(TransactionApiService);
  private readonly crud = inject(CrudActionsService);
  private readonly accountLookup = inject(AccountLookupService);
  private readonly allCategoryLookup = inject(AllCategoryLookupService);

  /** Ids das categorias não-sistema; null enquanto não carregou. */
  private readonly knownCategoryIds = computed(() =>
    this.allCategoryLookup.loaded() ? new Set(this.allCategoryLookup.items().map((c) => c.id)) : null,
  );

  protected readonly initialFilter = currentMonth();
  protected readonly filters: FilterField[] = [
    { key: 'period', type: 'dateRange', label: 'Período', fromKey: 'from', toKey: 'to' },
    { key: 'description', type: 'text', label: 'Descrição' },
    {
      key: 'accountId',
      type: 'lookup',
      label: 'Conta',
      options: computed(() => toAccountOptions(this.accountLookup.items())),
    },
    {
      key: 'categoryId',
      type: 'lookup',
      label: 'Categoria',
      // Inclui as arquivadas: o extrato também mostra lançamentos antigos.
      options: computed(() => toCategoryOptions(this.allCategoryLookup.items())),
    },
    {
      key: 'type',
      type: 'enum',
      label: 'Tipo',
      enumKey: 'transactionType',
      options: TRANSACTION_TYPES,
    },
    {
      key: 'status',
      type: 'enum',
      label: 'Situação',
      enumKey: 'transactionStatus',
      options: TRANSACTION_STATUSES,
    },
  ];
  protected readonly columns: ColumnDef<Transaction>[] = [
    { field: 'date', header: 'Data', type: 'date', sortField: 'transactionDate', width: '8rem' },
    { field: 'description', header: 'Descrição' },
    { field: 'category', header: 'Categoria', sortField: false, hideOnMobile: true },
    { field: 'account', header: 'Conta', sortField: false, hideOnMobile: true },
    { field: 'status', header: 'Situação', hideOnMobile: true },
    { field: 'amount', header: 'Valor', align: 'right' },
  ];
  private readonly editable = (t: Transaction) => readOnlyReason(t, this.knownCategoryIds()) === null;
  protected readonly actions: RowActionDef<Transaction>[] = [
    { ...EDIT_ACTION, visible: this.editable },
    { ...CLEAR_ACTION, visible: (t) => this.editable(t) && t.status === 'PENDING' },
    { ...DELETE_ACTION, visible: (t) => isDeletable(readOnlyReason(t, this.knownCategoryIds())) },
  ];
  protected readonly newItems: MenuItem[] = (['INCOME', 'EXPENSE', 'TRANSFER'] as const).map((type) => ({
    label: enumLabel('transactionType', type),
    icon:
      type === 'TRANSFER' ? 'pi pi-arrow-right-arrow-left' : type === 'INCOME' ? 'pi pi-arrow-up' : 'pi pi-arrow-down',
    command: () => this.create(type),
  }));

  protected readonly list = injectCrudList(this.api, {
    sort: { field: 'transactionDate', direction: 'desc' },
    initialFilter: this.initialFilter,
  });

  constructor() {
    this.accountLookup.ensureLoaded();
    this.allCategoryLookup.ensureLoaded();
  }

  protected readOnly(t: Transaction) {
    return readOnlyReason(t, this.knownCategoryIds());
  }

  protected readOnlyLabel(reason: ReadOnlyReason): string {
    return READ_ONLY_LABELS[reason];
  }

  protected onAction({ id, row }: RowActionEvent<Transaction>): void {
    if (id === EDIT_ACTION.id) this.edit(row);
    if (id === CLEAR_ACTION.id) {
      this.crud
        .run(() => this.api.update(row.id, toUpdateRequest(row, { status: 'CLEARED' })), 'Lançamento efetivado.')
        .subscribe(() => this.list.reload());
    }
    if (id === DELETE_ACTION.id) {
      this.crud
        .confirmAndRun('delete', row.description, () => this.api.delete(row.id))
        .subscribe(() => this.list.reload());
    }
  }

  private create(type: 'INCOME' | 'EXPENSE' | 'TRANSFER'): void {
    const header = NEW_TITLES[type];
    if (type === 'TRANSFER') this.reloadWhenSaved(this.crud.openForm(TransferFormComponent, header));
    else
      this.reloadWhenSaved(
        this.crud.openForm(TransactionFormComponent, header, { type } satisfies TransactionFormData),
      );
  }

  private edit(transaction: Transaction): void {
    if (transaction.type === 'TRANSFER') {
      this.reloadWhenSaved(this.crud.openForm(TransferFormComponent, 'Editar transferência', { transaction }));
    } else {
      const data: TransactionFormData = { type: transaction.type, transaction };
      this.reloadWhenSaved(this.crud.openForm(TransactionFormComponent, 'Editar lançamento', data));
    }
  }

  private reloadWhenSaved(saved$: ReturnType<CrudActionsService['openForm']>): void {
    saved$.subscribe((saved) => {
      if (saved) this.list.reload();
    });
  }
}
