import type { LocalDate } from '@shared/data';

export type GoalStatus = 'IN_PROGRESS' | 'ACHIEVED';
export type GoalEntryType = 'DEPOSIT' | 'WITHDRAWAL';

/**
 * Meta de economia. Os derivados vêm prontos da API: savedAmount (aportes − retiradas), remainingAmount, progress (0 a 100),
 * status, monthlyNeeded (nulo sem prazo, atingida ou vencida) e overdue.
 */
export interface Goal {
  id: string;
  name: string;
  icon: string | null;
  targetAmount: number;
  targetDate: LocalDate | null;
  archived: boolean;
  savedAmount: number;
  remainingAmount: number;
  progress: number;
  status: GoalStatus;
  monthlyNeeded: number | null;
  overdue: boolean;
  createdAt: string;
  updatedAt: string;
}

/** Corpo do POST e do PUT. */
export interface SaveGoalRequest {
  name: string;
  icon: string | null;
  targetAmount: number;
  targetDate: LocalDate | null;
}

export interface GoalFilter {
  archived: boolean;
  name: string;
}

/** Aporte ou retirada. Não gera lançamento nem mexe no saldo das contas. */
export interface GoalEntry {
  id: string;
  type: GoalEntryType;
  date: LocalDate;
  amount: number;
  description: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SaveGoalEntryRequest {
  type: GoalEntryType;
  date: LocalDate;
  amount: number;
  description: string | null;
}
