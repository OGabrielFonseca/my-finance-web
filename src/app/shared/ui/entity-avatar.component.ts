import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';

export type AvatarSize = 'sm' | 'md' | 'lg';

const SIZES: Record<AvatarSize, string> = {
  sm: 'size-7 rounded-lg text-[0.7rem]',
  md: 'size-9 rounded-[10px] text-xs',
  lg: 'size-10 rounded-xl text-sm',
};
const ICON_SIZES: Record<AvatarSize, string> = { sm: 'text-xs', md: 'text-sm', lg: 'text-base' };
const FALLBACK_COLOR = 'var(--p-slate-500)';

/** Até duas iniciais de um nome ("Mercado Livre" → "ML", "uber" → "U"). */
export function initials(name: string | null | undefined): string {
  const words = (name ?? '').trim().split(/\s+/).filter(Boolean);
  if (!words.length) return '?';
  const letters = words.length === 1 ? words[0].slice(0, 1) : words[0].slice(0, 1) + words[1].slice(0, 1);
  return letters.toUpperCase();
}

/**
 * Quadrado arredondado que representa um banco, empresa, conta ou categoria. Mostra, em ordem de preferência: o logo
 * (imageUrl; se a imagem falhar, cai para o próximo), o ícone do PrimeIcons tingido com a cor, ou as iniciais do nome.
 */
@Component({
  selector: 'app-entity-avatar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'inline-flex shrink-0' },
  template: `
    @if (showImage()) {
      <img
        [src]="imageUrl()"
        alt=""
        [class]="sizeClass()"
        class="bg-surface-0 object-contain ring-1 ring-surface-200 dark:ring-surface-700"
        (error)="failed.set(true)"
      />
    } @else {
      <span
        [class]="sizeClass()"
        class="inline-flex items-center justify-center font-semibold"
        [style.color]="color()"
        [style.background]="tint()"
        aria-hidden="true"
      >
        @if (icon(); as icon) {
          <i [class]="icon + ' ' + iconSize()"></i>
        } @else {
          {{ letters() }}
        }
      </span>
    }
  `,
})
export class EntityAvatarComponent {
  readonly name = input<string | null>(null);
  readonly imageUrl = input<string | null>(null);
  readonly icon = input<string | null>(null);
  readonly color = input<string | null, string | null | undefined>(FALLBACK_COLOR, {
    transform: (value) => value || FALLBACK_COLOR,
  });
  readonly size = input<AvatarSize>('md');

  protected readonly failed = signal(false);
  protected readonly showImage = computed(() => !!this.imageUrl() && !this.failed());
  protected readonly letters = computed(() => initials(this.name()));
  protected readonly sizeClass = computed(() => SIZES[this.size()]);
  protected readonly iconSize = computed(() => ICON_SIZES[this.size()]);
  /** Fundo: a própria cor com 12% de opacidade. */
  protected readonly tint = computed(() => `color-mix(in srgb, ${this.color()}, transparent 88%)`);
}
