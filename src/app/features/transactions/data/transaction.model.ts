import type { AccountSummary } from '@features/accounts';
import type { CategorySummary } from '@features/categories';
import type { LocalDate } from '@shared/data';
import { toLocalDate } from '@shared/data';

export const TRANSACTION_TYPES = ['INCOME', 'EXPENSE', 'TRANSFER'] as const;
export type TransactionType = (typeof TRANSACTION_TYPES)[number];

export const TRANSACTION_STATUSES = ['PENDING', 'CLEARED'] as const;
export type TransactionStatus = (typeof TRANSACTION_STATUSES)[number];

/** Lançamento como a API devolve (conta, destino e categoria vêm resumidos). */
export interface Transaction {
  id: string;
  type: TransactionType;
  description: string;
  amount: number;
  date: LocalDate;
  status: TransactionStatus;
  /** Nulo em compra no cartão (o lançamento é da fatura). */
  account: AccountSummary;
  destinationAccount: AccountSummary | null;
  category: CategorySummary | null;
  creditCardInvoiceId: string | null;
  installmentGroupId: string | null;
  installmentNumber: number | null;
  installmentTotal: number | null;
  notes: string | null;
  /** Regra recorrente que gerou o lançamento (nulo se lançado à mão). */
  recurringRuleId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateTransactionRequest {
  type: TransactionType;
  description: string;
  amount: number;
  date: LocalDate;
  status?: TransactionStatus;
  accountId: string;
  categoryId: string;
  notes?: string;
}

export interface UpdateTransactionRequest {
  description: string;
  amount: number;
  date: LocalDate;
  status: TransactionStatus;
  accountId: string;
  destinationAccountId?: string;
  categoryId?: string;
  notes?: string;
}

export interface CreateTransferRequest {
  fromAccountId: string;
  toAccountId: string;
  description: string;
  amount: number;
  date: LocalDate;
  status?: TransactionStatus;
  notes?: string;
}

/** Query params de GET /transactions. */
export interface TransactionFilter {
  from: LocalDate;
  to: LocalDate;
  accountId: string;
  categoryId: string;
  creditCardInvoiceId: string;
  type: TransactionType;
  status: TransactionStatus;
  description: string;
}

export type ReadOnlyReason = 'card' | 'payment' | 'system';

/** Nome fixo da categoria de sistema do pagamento de fatura (CategoryService.INVOICE_PAYMENT na API). */
export const INVOICE_PAYMENT_CATEGORY = 'Pagamento de fatura';

/**
 * Lançamentos de cartão e de categoria de sistema não são editados pelo extrato. O lançamento não diz se a categoria é
 * de sistema; ela é a que não aparece em /categories/options (knownCategoryIds). Enquanto as categorias não carregam
 * (null), só o cartão é considerado. O pagamento de fatura é estornado pela fatura ('payment').
 */
export function readOnlyReason(t: Transaction, knownCategoryIds: ReadonlySet<string> | null): ReadOnlyReason | null {
  if (t.creditCardInvoiceId) return 'card';
  if (knownCategoryIds && t.category && !knownCategoryIds.has(t.category.id)) {
    return t.category.name === INVOICE_PAYMENT_CATEGORY ? 'payment' : 'system';
  }
  return null;
}

/** Os demais lançamentos de sistema (transferência aprovada na fila, ajuste de saldo) podem ser excluídos. */
export function isDeletable(reason: ReadOnlyReason | null): boolean {
  return reason === null || reason === 'system';
}

/** Corpo do PUT a partir do lançamento atual (ex.: efetivar = mudar só o status). */
export function toUpdateRequest(
  t: Transaction,
  changes: Partial<UpdateTransactionRequest> = {},
): UpdateTransactionRequest {
  return {
    description: t.description,
    amount: t.amount,
    date: t.date,
    status: t.status,
    accountId: t.account.id,
    destinationAccountId: t.destinationAccount?.id,
    categoryId: t.category?.id,
    notes: t.notes ?? undefined,
    ...changes,
  };
}

/** Mesma regra do backend quando o status não é informado: data futura é PENDING. */
export function statusForDate(date: Date, today = new Date()): TransactionStatus {
  return toLocalDate(date) > toLocalDate(today) ? 'PENDING' : 'CLEARED';
}
