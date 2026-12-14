import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** Seção em card: título opcional, ações à direita (atributo cardActions) e conteúdo. */
@Component({
  selector: 'app-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'app-surface flex min-w-0 flex-col gap-4 p-5' },
  template: `
    @if (title()) {
      <header class="flex flex-wrap items-center gap-2">
        <h2 class="m-0 flex-1 text-base font-semibold">{{ title() }}</h2>
        <ng-content select="[cardActions]" />
      </header>
    }
    <ng-content />
  `,
})
export class CardComponent {
  readonly title = input<string | null>(null);
}
