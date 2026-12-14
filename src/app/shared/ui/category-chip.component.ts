import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

const FALLBACK_COLOR = 'var(--p-slate-500)';

/** Nome da categoria em pílula tingida com a cor dela, com o ícone à esquerda. */
@Component({
  selector: 'app-category-chip',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span
      class="inline-flex max-w-full items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium whitespace-nowrap"
      [style.color]="textColor()"
      [style.background]="tint()"
    >
      <i [class]="(icon() || 'pi pi-tag') + ' text-[0.7rem]'" aria-hidden="true"></i>
      <span class="truncate">{{ name() }}</span>
    </span>
  `,
})
export class CategoryChipComponent {
  readonly name = input.required<string>();
  readonly color = input<string | null>(null);
  readonly icon = input<string | null>(null);

  private readonly base = computed(() => this.color() || FALLBACK_COLOR);
  /** Texto: a cor misturada com a do texto, que escurece no tema claro e clareia no escuro (contraste nos dois). */
  protected readonly textColor = computed(() => `color-mix(in srgb, ${this.base()}, var(--p-text-color) 35%)`);
  protected readonly tint = computed(() => `color-mix(in srgb, ${this.base()}, transparent 88%)`);
}
