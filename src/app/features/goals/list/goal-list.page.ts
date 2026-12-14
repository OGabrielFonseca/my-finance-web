import { CurrencyPipe, DatePipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { injectCrudList } from '@shared/crud/list';
import { CrudActionsService, CrudPageComponent } from '@shared/crud/page';
import { EmptyStateComponent, EntityAvatarComponent } from '@shared/ui';
import type { MenuItem } from 'primeng/api';
import { Button } from 'primeng/button';
import { Menu } from 'primeng/menu';
import { ProgressBar } from 'primeng/progressbar';
import { SelectButton } from 'primeng/selectbutton';
import { Skeleton } from 'primeng/skeleton';

import { goalHint, goalIcon } from '../data/goal-display';
import { GoalApiService } from '../data/goal-api.service';
import type { Goal, GoalEntryType, GoalFilter } from '../data/goal.model';
import { GoalEntryFormComponent } from '../entry-form/goal-entry-form.component';
import { GoalFormComponent } from '../form/goal-form.component';
import { GoalHistoryComponent } from '../history/goal-history.component';

/** Tamanho da página: metas costumam ser poucas, então a grade mostra todas de uma vez. */
const PAGE_SIZE = 100;

@Component({
  selector: 'app-goal-list-page',
  imports: [
    CurrencyPipe,
    DatePipe,
    DecimalPipe,
    FormsModule,
    CrudPageComponent,
    EmptyStateComponent,
    EntityAvatarComponent,
    Button,
    Menu,
    ProgressBar,
    SelectButton,
    Skeleton,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './goal-list.page.html',
})
export class GoalListPage {
  private readonly api = inject(GoalApiService);
  private readonly crud = inject(CrudActionsService);

  protected readonly goalIcon = goalIcon;
  protected readonly goalHint = goalHint;

  protected readonly archived = signal(false);
  protected readonly views = [
    { label: 'Ativas', value: false },
    { label: 'Arquivadas', value: true },
  ];

  protected readonly list = injectCrudList(this.api, {
    sort: { field: 'createdAt', direction: 'desc' },
    size: PAGE_SIZE,
    initialFilter: { archived: false } satisfies Partial<GoalFilter>,
  });

  /** Itens do menu "mais ações", montados para a meta clicada. */
  protected readonly menuItems = signal<MenuItem[]>([]);

  protected onViewChange(archived: boolean): void {
    this.archived.set(archived);
    this.list.setFilter({ archived });
  }

  protected openForm(goal?: Goal): void {
    this.crud.openForm(GoalFormComponent, goal ? 'Editar meta' : 'Nova meta', { goal }).subscribe((saved) => {
      if (saved) this.list.reload();
    });
  }

  protected openEntry(goal: Goal, type: GoalEntryType): void {
    const header = `${type === 'DEPOSIT' ? 'Aporte' : 'Retirada'} em ${goal.name}`;
    this.crud.openForm(GoalEntryFormComponent, header, { goal, type }).subscribe((saved) => {
      if (saved) this.list.reload();
    });
  }

  protected openHistory(goal: Goal): void {
    this.crud.openForm(GoalHistoryComponent, `Histórico de ${goal.name}`, { goal }).subscribe(() => this.list.reload());
  }

  protected openMenu(event: Event, menu: Menu, goal: Goal): void {
    this.menuItems.set([
      { label: 'Histórico', icon: 'pi pi-history', command: () => this.openHistory(goal) },
      ...(goal.archived
        ? [{ label: 'Desarquivar', icon: 'pi pi-replay', command: () => this.unarchive(goal) }]
        : [
            { label: 'Editar', icon: 'pi pi-pencil', command: () => this.openForm(goal) },
            {
              label: 'Arquivar',
              icon: 'pi pi-inbox',
              command: () =>
                this.crud
                  .confirmAndRun('archive', goal.name, () => this.api.archive(goal.id))
                  .subscribe(() => this.list.reload()),
            },
          ]),
      {
        label: 'Excluir',
        icon: 'pi pi-trash',
        command: () =>
          this.crud
            .confirmAndRun('delete', goal.name, () => this.api.delete(goal.id))
            .subscribe(() => this.list.reload()),
      },
    ]);
    menu.toggle(event);
  }

  private unarchive(goal: Goal): void {
    this.crud.run(() => this.api.unarchive(goal.id), 'Meta desarquivada.').subscribe(() => this.list.reload());
  }
}
