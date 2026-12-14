import { goalHint, goalIcon } from './goal-display';
import type { Goal } from './goal.model';

const base: Goal = {
  id: 'g1',
  name: 'Viagem',
  icon: null,
  targetAmount: 1000,
  targetDate: null,
  archived: false,
  savedAmount: 0,
  remainingAmount: 1000,
  progress: 0,
  status: 'IN_PROGRESS',
  monthlyNeeded: null,
  overdue: false,
  createdAt: '',
  updatedAt: '',
};

describe('goal-display', () => {
  it('meta atingida tem dica de sucesso', () => {
    expect(goalHint({ ...base, status: 'ACHIEVED', remainingAmount: 0 })).toEqual({
      text: 'Meta atingida',
      tone: 'success',
    });
  });

  it('prazo vencido avisa quanto falta', () => {
    const hint = goalHint({ ...base, overdue: true, targetDate: '2026-01-01', remainingAmount: 250 });
    expect(hint.tone).toBe('danger');
    expect(hint.text).toMatch(/^Prazo vencido, faltam R\$\s250,00$/);
  });

  it('com prazo, mostra quanto guardar por mês', () => {
    const hint = goalHint({ ...base, targetDate: '2027-03-10', monthlyNeeded: 33.34 });
    expect(hint.tone).toBe('info');
    expect(hint.text).toMatch(/^Guarde R\$\s33,34 por mês$/);
  });

  it('sem prazo, mostra quanto falta', () => {
    const hint = goalHint({ ...base, remainingAmount: 700 });
    expect(hint.tone).toBe('muted');
    expect(hint.text).toMatch(/^Faltam R\$\s700,00$/);
  });

  it('meta sem ícone usa a bandeira', () => {
    expect(goalIcon(base)).toBe('pi pi-flag');
    expect(goalIcon({ ...base, icon: 'pi pi-car' })).toBe('pi pi-car');
  });
});
