import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

import type { MoneyKind } from './money.component';
import { MoneyComponent } from './money.component';

const TONES: Record<MoneyKind | 'NEUTRAL', string> = {
  INCOME: 'var(--app-income)',
  EXPENSE: 'var(--app-expense)',
  TRANSFER: 'var(--app-transfer)',
  NEUTRAL: 'var(--p-primary-color)',
};

/** Card de indicador do dashboard: ícone tingido, rótulo, valor em BRL e uma nota opcional. */
@Component({
  selector: 'app-stat-card',
  imports: [MoneyComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'app-surface flex flex-col gap-3 px-5 py-4' },
  template: `
    <span class="flex items-center gap-2.5 font-medium text-muted-color">
      <span
        class="inline-flex size-9 items-center justify-center rounded-[10px]"
        [style.color]="tone()"
        [style.background]="tint()"
        aria-hidden="true"
      >
        <i [class]="icon()"></i>
      </span>
      {{ label() }}
    </span>
    <span class="text-2xl font-bold tracking-tight">
      <app-money [amount]="value()" [kind]="kind()" />
    </span>
    @if (note()) {
      <span class="text-xs text-muted-color">{{ note() }}</span>
    }
  `,
})
export class StatCardComponent {
  readonly label = input.required<string>(); // chave i18n
  readonly value = input.required<number>();
  readonly icon = input('pi pi-wallet');
  readonly kind = input<MoneyKind | null>(null);
  readonly note = input<string | null>(null);

  protected readonly tone = computed(() => TONES[this.kind() ?? 'NEUTRAL']);
  protected readonly tint = computed(() => `color-mix(in srgb, ${this.tone()}, transparent 88%)`);
}
