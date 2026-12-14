import type { Goal } from './goal.model';

/** Ícones oferecidos no formulário (classes do PrimeIcons). */
export const GOAL_ICONS: readonly { icon: string; label: string }[] = [
  { icon: 'pi pi-flag', label: 'Bandeira' },
  { icon: 'pi pi-shield', label: 'Reserva' },
  { icon: 'pi pi-globe', label: 'Viagem' },
  { icon: 'pi pi-car', label: 'Carro' },
  { icon: 'pi pi-home', label: 'Casa' },
  { icon: 'pi pi-graduation-cap', label: 'Estudos' },
  { icon: 'pi pi-heart', label: 'Saúde' },
  { icon: 'pi pi-gift', label: 'Presente' },
  { icon: 'pi pi-briefcase', label: 'Trabalho' },
  { icon: 'pi pi-mobile', label: 'Celular' },
  { icon: 'pi pi-desktop', label: 'Computador' },
  { icon: 'pi pi-sun', label: 'Férias' },
  { icon: 'pi pi-trophy', label: 'Conquista' },
  { icon: 'pi pi-star', label: 'Sonho' },
];

export const DEFAULT_GOAL_ICON = 'pi pi-flag';

export function goalIcon(goal: Pick<Goal, 'icon'>): string {
  return goal.icon ?? DEFAULT_GOAL_ICON;
}

export type GoalHintTone = 'success' | 'danger' | 'info' | 'muted';

const money = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

/** Linha de status do card: atingida, prazo vencido, ritmo mensal ou quanto falta. */
export function goalHint(goal: Goal): { text: string; tone: GoalHintTone } {
  if (goal.status === 'ACHIEVED') return { text: 'Meta atingida', tone: 'success' };
  const remaining = money.format(goal.remainingAmount);
  if (goal.overdue) return { text: `Prazo vencido, faltam ${remaining}`, tone: 'danger' };
  if (goal.monthlyNeeded !== null) {
    return { text: `Guarde ${money.format(goal.monthlyNeeded)} por mês`, tone: 'info' };
  }
  return { text: `Faltam ${remaining}`, tone: 'muted' };
}
