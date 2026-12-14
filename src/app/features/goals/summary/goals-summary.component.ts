import { CurrencyPipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { CardComponent, EmptyStateComponent, EntityAvatarComponent } from '@shared/ui';
import { ProgressBar } from 'primeng/progressbar';
import { Skeleton } from 'primeng/skeleton';
import { catchError, of } from 'rxjs';

import { goalIcon } from '../data/goal-display';
import { GoalApiService } from '../data/goal-api.service';
import type { Goal } from '../data/goal.model';

/** Quantas metas em andamento o card do dashboard mostra. */
const SHOWN = 3;

/** Card do dashboard: as metas em andamento mais recentes, com barra e percentual. Independe do mês escolhido. */
@Component({
  selector: 'app-goals-summary',
  imports: [
    CurrencyPipe,
    DecimalPipe,
    RouterLink,
    CardComponent,
    EmptyStateComponent,
    EntityAvatarComponent,
    ProgressBar,
    Skeleton,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-card title="Metas">
      <a cardActions routerLink="/goals" class="text-sm font-medium text-primary">{{ 'Ver todas' }}</a>

      @if (goals(); as list) {
        @if (shown().length) {
          <ul class="m-0 grid list-none grid-cols-1 gap-4 p-0 md:grid-cols-3">
            @for (goal of shown(); track goal.id) {
              <li class="flex flex-col gap-2">
                <span class="flex items-center gap-2">
                  <app-entity-avatar
                    [name]="goal.name"
                    [icon]="goalIcon(goal)"
                    color="var(--p-primary-color)"
                    size="sm"
                  />
                  <span class="flex-1 truncate font-medium">{{ goal.name }}</span>
                  <span class="text-sm tabular-nums">{{ goal.progress | number: '1.0-0' }}%</span>
                </span>
                <p-progressbar [value]="goal.progress" [showValue]="false" styleClass="h-2" />
                <span class="text-sm text-muted-color tabular-nums">
                  {{ goal.savedAmount | currency }} {{ 'de' }} {{ goal.targetAmount | currency }}
                </span>
              </li>
            }
          </ul>
        } @else if (list.length) {
          <app-empty-state message="Todas as suas metas foram atingidas." icon="pi pi-trophy" />
        } @else {
          <app-empty-state message="Nenhuma meta ainda." icon="pi pi-flag">
            <a routerLink="/goals" class="text-sm font-medium text-primary">{{ 'Criar uma meta' }}</a>
          </app-empty-state>
        }
      } @else {
        <p-skeleton height="4.5rem" />
      }
    </app-card>
  `,
})
export class GoalsSummaryComponent {
  private readonly api = inject(GoalApiService);
  protected readonly goalIcon = goalIcon;

  /** null enquanto carrega; em erro, lista vazia (o errorInterceptor já avisou). */
  protected readonly goals = signal<Goal[] | null>(null);
  protected readonly shown = computed(() =>
    (this.goals() ?? []).filter((goal) => goal.status === 'IN_PROGRESS').slice(0, SHOWN),
  );

  constructor() {
    this.api
      .list({ archived: false }, { page: 0, size: 50, sort: { field: 'createdAt', direction: 'desc' } })
      .pipe(
        catchError(() => of(null)),
        takeUntilDestroyed(),
      )
      .subscribe((page) => this.goals.set(page?.items ?? []));
  }
}
