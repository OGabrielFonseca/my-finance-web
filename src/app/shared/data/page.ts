import { type Observable, concatMap, from, of, reduce } from 'rxjs';

/** Espelha o PageResponse do backend. */
export interface PageResponse<T> {
  items: T[];
  page: number; // começa em 0
  size: number;
  totalItems: number;
  totalPages: number;
}

export interface SortSpec {
  field: string; // atributo da ENTIDADE no backend (ex.: 'transactionDate')
  direction: 'asc' | 'desc';
}

export interface PageRequest {
  page: number;
  size: number;
  sort?: SortSpec;
}

export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 100;

export function samePageRequest(a: PageRequest, b: PageRequest): boolean {
  return (
    a.page === b.page && a.size === b.size && a.sort?.field === b.sort?.field && a.sort?.direction === b.sort?.direction
  );
}

/**
 * Todos os itens de um endpoint paginado: busca a primeira página e, se houver mais, as seguintes em sequência
 * (o backend limita cada página a MAX_PAGE_SIZE). Usado por seletores e listas que precisam do conjunto completo.
 */
export function fetchAllPages<T>(load: (page: number) => Observable<PageResponse<T>>): Observable<T[]> {
  return load(0).pipe(
    concatMap((first) => {
      if (first.totalPages <= 1) return of(first.items);
      const rest = Array.from({ length: first.totalPages - 1 }, (_, index) => index + 1);
      return from(rest).pipe(
        concatMap((page) => load(page)),
        reduce((items, page) => [...items, ...page.items], first.items),
      );
    }),
  );
}
