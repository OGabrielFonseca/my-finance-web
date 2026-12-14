import { frequencyText } from './recurring.model';

describe('frequencyText', () => {
  it('mensal usa o dia do início', () => {
    expect(frequencyText('MONTHLY', '2026-01-10')).toBe('Todo dia 10');
  });

  it('semanal usa o dia da semana, com o artigo certo', () => {
    expect(frequencyText('WEEKLY', '2026-12-14')).toBe('Toda segunda-feira');
    expect(frequencyText('WEEKLY', '2026-12-13')).toBe('Todo domingo');
  });

  it('anual usa dia e mês', () => {
    expect(frequencyText('YEARLY', '2027-03-05')).toBe('Todo ano em 05/03');
  });
});
