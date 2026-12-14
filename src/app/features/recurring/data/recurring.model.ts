import type { AccountSummary } from '@features/accounts';
import type { CategorySummary } from '@features/categories';
import type { CreditCardSummary } from '@features/credit-cards';
import type { LocalDate } from '@shared/data';
import { fromLocalDate } from '@shared/data';

export const FREQUENCIES = ['MONTHLY', 'WEEKLY', 'YEARLY'] as const;
export type Frequency = (typeof FREQUENCIES)[number];

export const RULE_STATUSES = ['ACTIVE', 'PAUSED', 'ENDED'] as const;
export type RuleStatus = (typeof RULE_STATUSES)[number];

export type RecurringType = 'INCOME' | 'EXPENSE';

/**
 * Regra recorrente como a API devolve. account ou creditCard vem preenchido, nunca os dois. nextOccurrence é a
 * próxima data a partir de hoje (nula se pausada ou encerrada); monthlyAmount, o equivalente mensal do valor.
 */
export interface RecurringRule {
  id: string;
  type: RecurringType;
  description: string;
  amount: number;
  category: CategorySummary;
  account: AccountSummary | null;
  creditCard: CreditCardSummary | null;
  frequency: Frequency;
  startDate: LocalDate;
  endDate: LocalDate | null;
  active: boolean;
  status: RuleStatus;
  nextOccurrence: LocalDate | null;
  monthlyAmount: number;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

/** Corpo do POST e do PUT. accountId ou creditCardId (cartão só com despesa). */
export interface RecurringRuleRequest {
  type: RecurringType;
  description: string;
  amount: number;
  categoryId: string;
  accountId?: string;
  creditCardId?: string;
  frequency: Frequency;
  startDate: LocalDate;
  endDate?: LocalDate;
  notes?: string;
}

/** Query params de GET /recurring-rules. */
export interface RecurringRuleFilter {
  active: boolean;
  type: RecurringType;
  search: string;
}

export interface RecurringSummary {
  monthlyExpense: number;
  monthlyIncome: number;
  activeCount: number;
}

const WEEKDAYS = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];

/** Frequência em texto, ancorada na data de início: "Todo dia 10", "Toda segunda-feira", "Todo ano em 15/03". */
export function frequencyText(frequency: Frequency, startDate: LocalDate): string {
  const start = fromLocalDate(startDate);
  switch (frequency) {
    case 'MONTHLY':
      return `Todo dia ${start.getDate()}`;
    case 'WEEKLY': {
      const day = start.getDay();
      return `${day === 0 || day === 6 ? 'Todo' : 'Toda'} ${WEEKDAYS[day]}`;
    }
    case 'YEARLY':
      return `Todo ano em ${String(start.getDate()).padStart(2, '0')}/${String(start.getMonth() + 1).padStart(2, '0')}`;
  }
}
