import type { CreditCardSummary } from '../../credit-cards/data/credit-card.model';
import type { CategorySummary } from '../../categories/data/category.model';

export const IMPORT_STATUSES = ['PENDING', 'APPROVED', 'IGNORED'] as const;
export type ImportStatus = (typeof IMPORT_STATUSES)[number];

export type ImportKind = 'ACCOUNT_TRANSACTION' | 'CARD_PURCHASE';

/** Origem do item na fila unificada: banco conectado (Pluggy) ou arquivo enviado. */
export const IMPORT_SOURCES = ['PLUGGY', 'FILE'] as const;
export type ImportSource = (typeof IMPORT_SOURCES)[number];

/** Fatura que uma saída de conta pode pagar (pedido P3 ao backend: ausente até o backend entregar). */
export interface SuggestedInvoice {
  id: string;
  creditCard: CreditCardSummary;
  total: number;
  dueDate: string;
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
  /** Origem do item (fila unificada, /imports). */
  source?: ImportSource | null;
}

/** Query params de GET /imports. `from`/`to` vêm do período; `accountLinkId` é o vínculo da conta de origem. */
export interface ImportFilter {
  status: ImportStatus;
  accountLinkId: string;
  possibleTransfer: 'true';
  from: string;
  to: string;
  source: ImportSource;
}

export interface ApproveItem {
  id: string;
  /** Obrigatório, exceto na sugestão de pagamento de fatura (asInvoicePayment). */
  categoryId?: string;
  /** Descrição do lançamento criado; omitida = a do banco. */
  description?: string;
  /** true aprova a saída como pagamento da fatura sugerida; a categoria de sistema é usada. */
  asInvoicePayment?: boolean;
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
 * Separa a seleção. Sugestão de pagamento de fatura vai com asInvoicePayment e sem categoria. Os demais itens vão com a
 * categoria escolhida; os sem categoria ficam de fora e são contados.
 */
/**
 * Monta o lote de aprovação. Item com sugestão de fatura vai como pagamento quando {@code asPayment} diz que sim;
 * senão segue como lançamento comum e precisa de categoria, como os demais.
 */
export function toApproveRequest(
  selected: readonly ImportItem[],
  categoryByItem: ReadonlyMap<string, string>,
  asPayment: (item: ImportItem) => boolean = defaultAsInvoicePayment,
): { request: ApproveRequest; withoutCategory: number } {
  const items: ApproveItem[] = [];
  let withoutCategory = 0;
  for (const item of selected) {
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

/** Tipo do extrato lido do OFX: extrato de conta ou fatura de cartão. */
export type FileKind = 'ACCOUNT' | 'CREDIT_CARD';

/** POST /imports/files/preview: o que o arquivo traz, sem gravar nada. */
export interface FilePreview {
  kind: FileKind;
  institution: string | null;
  /** Número da conta mascarado ("•••• 1234"). */
  accountId: string | null;
  from: string | null;
  to: string | null;
  transactions: number;
  /** Mais de um extrato no arquivo: só o primeiro é importado. */
  statements: number;
  /** Conta ou cartão que já recebeu este número de conta. */
  suggestedTargetId: string | null;
}

/** POST /imports/files. */
export interface FileImportResult {
  created: number;
  alreadyImported: number;
  skipped: number;
}

function plural(count: number, one: string, many: string): string {
  return `${count} ${count === 1 ? one : many}`;
}

/** Texto do aviso depois do envio: "3 itens na fila · 2 já estavam na fila · 1 linha ignorada". */
export function fileImportSummary(result: FileImportResult): string {
  const parts = [plural(result.created, 'item novo na fila', 'itens novos na fila')];
  if (result.alreadyImported) parts.push(plural(result.alreadyImported, 'já estava na fila', 'já estavam na fila'));
  if (result.skipped) parts.push(plural(result.skipped, 'linha ignorada', 'linhas ignoradas'));
  return parts.join(' · ');
}
