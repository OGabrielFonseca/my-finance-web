import type { CreditCardSummary } from '../../credit-cards/data/credit-card.model';
import type { CategorySummary } from '../../categories/data/category.model';

export const IMPORT_STATUSES = ['PENDING', 'APPROVED', 'IGNORED'] as const;
export type ImportStatus = (typeof IMPORT_STATUSES)[number];

export type ImportKind = 'ACCOUNT_TRANSACTION' | 'CARD_PURCHASE';

/** Fatura que uma saída de conta pode pagar (pedido P3 ao backend: ausente até o backend entregar). */
export interface SuggestedInvoice {
  id: string;
  creditCard: CreditCardSummary;
  total: number;
  dueDate: string;
}

/** Lançamento previsto por uma regra recorrente que corresponde ao item ("efetivar o previsto"). */
export interface RecurringSuggestion {
  transactionId: string;
  ruleId: string | null;
  description: string;
  amount: number;
  date: string;
}

/** Item da fila de revisão (GET /imports). */
export interface ImportItem {
  id: string;
  date: string;
  description: string;
  amount: number;
  type: 'INCOME' | 'EXPENSE' | 'TRANSFER';
  /** Nulo em compra de cartão. */
  account: { id: string; name: string; type: string } | null;
  externalCategoryName: string | null;
  suggestedCategory: CategorySummary | null;
  possibleTransfer: boolean;
  /** Lançamento parecido já existente (mesma conta, tipo e valor, data ± 3 dias). Só ACCOUNT_TRANSACTION. */
  possibleDuplicate: { id: string; description: string; amount: number; date: string } | null;
  status: ImportStatus;
  kind: ImportKind;
  /** Só CARD_PURCHASE. */
  card: CreditCardSummary | null;
  installmentNumber: number | null;
  installmentTotal: number | null;
  /** Só ACCOUNT_TRANSACTION: saída que pode ser pagamento de fatura. */
  suggestedInvoiceId: string | null;
  suggestedInvoice?: SuggestedInvoice | null;
  /** Só CARD_PURCHASE: compra parecida já lançada à mão no cartão. */
  possibleDuplicatePurchase: boolean;
  /** Data da compra no cartão informada pelo banco (CARD_PURCHASE); a data do item é a da parcela. */
  purchaseDate?: string | null;
  /** Previsto de regra recorrente que o item pode efetivar; com ele, os avisos de duplicata não vêm. */
  suggestedRecurring?: RecurringSuggestion | null;
}

/** Query params de GET /imports. `from`/`to` vêm do período; `accountLinkId` é o vínculo da conta de origem. */
export interface ImportFilter {
  status: ImportStatus;
  accountLinkId: string;
  possibleTransfer: 'true';
  from: string;
  to: string;
}

export interface ApproveItem {
  id: string;
  /** Obrigatório, exceto na sugestão de pagamento de fatura (asInvoicePayment). */
  categoryId?: string;
  /** Descrição do lançamento criado; omitida = a do banco. */
  description?: string;
  /** true aprova a saída como pagamento da fatura sugerida; a categoria de sistema é usada. */
  asInvoicePayment?: boolean;
  /** Efetiva este previsto (o suggestedRecurring do item) com valor e data do banco; a categoria dele é mantida. */
  recurringTransactionId?: string;
}

export interface ApproveRequest {
  items: ApproveItem[];
}

export interface ApproveResponse {
  approved: number;
}

export interface IgnoreRequest {
  ids: string[];
}

export interface ImportCount {
  pending: number;
}

/**
 * Monta o lote de aprovação. Item com previsto de recorrência vai efetivando o previsto quando {@code asRecurring} diz
 * que sim; item com sugestão de fatura vai como pagamento quando {@code asPayment} diz que sim. Os dois dispensam
 * categoria. Os demais seguem como lançamento comum e precisam de categoria; os sem categoria ficam de fora e são contados.
 */
export function toApproveRequest(
  selected: readonly ImportItem[],
  categoryByItem: ReadonlyMap<string, string>,
  asPayment: (item: ImportItem) => boolean = defaultAsInvoicePayment,
  asRecurring: (item: ImportItem) => boolean = hasRecurringSuggestion,
): { request: ApproveRequest; withoutCategory: number } {
  const items: ApproveItem[] = [];
  let withoutCategory = 0;
  for (const item of selected) {
    if (item.suggestedRecurring && asRecurring(item)) {
      items.push({ id: item.id, recurringTransactionId: item.suggestedRecurring.transactionId });
      continue;
    }
    if (isInvoicePayment(item) && asPayment(item)) {
      items.push({ id: item.id, asInvoicePayment: true });
      continue;
    }
    const categoryId = categoryByItem.get(item.id);
    if (categoryId) items.push({ id: item.id, categoryId });
    else withoutCategory++;
  }
  return { request: { items }, withoutCategory };
}

/** Saída de conta que a API sugere como pagamento de uma fatura. */
export function isInvoicePayment(item: ImportItem): boolean {
  return item.kind === 'ACCOUNT_TRANSACTION' && !!item.suggestedInvoiceId;
}

/**
 * Escolha inicial da tela: aprovar como pagamento quando a fatura sugerida ainda existe. Se ela sumiu
 * ({@code suggestedInvoice} nulo), o pagamento falharia; o item começa como lançamento comum.
 */
export function defaultAsInvoicePayment(item: ImportItem): boolean {
  return isInvoicePayment(item) && item.suggestedInvoice !== null;
}

/** Item que corresponde a um lançamento previsto por regra recorrente. Por padrão, a tela efetiva o previsto. */
export function hasRecurringSuggestion(item: ImportItem): boolean {
  return !!item.suggestedRecurring;
}
