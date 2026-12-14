import { HttpBackend, HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { catchError, map, of } from 'rxjs';

/** Snapshot público da página de status da Pluggy: sem autenticação e com CORS aberto. */
export const PLUGGY_STATUS_URL = 'https://status.pluggy.ai/api/status';
export const INSTITUTIONS_STORAGE_KEY = 'mf.institutions';
const MAX_AGE_MS = 24 * 60 * 60 * 1000;

export interface Institution {
  id: string;
  name: string;
  logoUrl: string;
}

interface StatusInstitution {
  pluggy_id?: string | number;
  name?: string;
  logo_url?: string | null;
}

interface StoredCatalog {
  at: number;
  items: Institution[];
}

/** Nome comparável: minúsculas, sem acentos e só letras e números ("Itaú Unibanco" → "itauunibanco"). */
export function normalizeInstitution(name: string | null | undefined): string {
  return (name ?? '')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

/** Instituições com logo, sem repetir nome (a Pluggy tem conectores diretos e de Open Finance do mesmo banco). */
export function toInstitutions(raw: readonly StatusInstitution[]): Institution[] {
  const byName = new Map<string, Institution>();
  for (const item of raw) {
    const name = item.name?.trim();
    const key = normalizeInstitution(name);
    if (!name || !key || !item.logo_url || byName.has(key)) continue;
    byName.set(key, { id: String(item.pluggy_id ?? key), name, logoUrl: item.logo_url });
  }
  return [...byName.values()].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
}

/**
 * Logo da instituição pelo nome: igual (ignorando acentos, caixa e espaços) ou, se não houver, a instituição de nome mais
 * curto que começa com o nome dado ("Itaú" → "Itaú Unibanco").
 */
export function findInstitution(catalog: readonly Institution[], name: string | null | undefined): Institution | null {
  const key = normalizeInstitution(name);
  if (key.length < 2) return null;
  let prefixMatch: Institution | null = null;
  for (const institution of catalog) {
    const candidate = normalizeInstitution(institution.name);
    if (candidate === key) return institution;
    if (candidate.startsWith(key) && (!prefixMatch || institution.name.length < prefixMatch.name.length)) {
      prefixMatch = institution;
    }
  }
  return prefixMatch;
}

/**
 * Catálogo de bancos com logo, da página de status da Pluggy. Carregado uma vez e guardado no localStorage por um dia.
 * Usa um HttpClient sem interceptors: não é a nossa API, então não leva token nem mostra toast quando falha (sem
 * catálogo, os avatares só caem para o ícone).
 */
@Injectable({ providedIn: 'root' })
export class InstitutionCatalogService {
  private readonly http = new HttpClient(inject(HttpBackend));
  private readonly state = signal<Institution[]>(readStored() ?? []);
  private requested = this.state().length > 0;

  readonly institutions = this.state.asReadonly();
  readonly names = computed(() => this.state().map((institution) => institution.name));

  /** Busca o catálogo se ainda não estiver em memória. Pode ser chamado por qualquer tela. */
  load(): void {
    if (this.requested) return;
    this.requested = true;
    this.http
      .get<{ institutions?: StatusInstitution[] }>(PLUGGY_STATUS_URL)
      .pipe(
        map((response) => toInstitutions(response.institutions ?? [])),
        catchError(() => of([] as Institution[])),
      )
      .subscribe((items) => {
        this.state.set(items);
        if (items.length) localStorage.setItem(INSTITUTIONS_STORAGE_KEY, JSON.stringify({ at: Date.now(), items }));
      });
  }

  logoFor(name: string | null | undefined): string | null {
    return findInstitution(this.state(), name)?.logoUrl ?? null;
  }
}

function readStored(now = Date.now()): Institution[] | null {
  try {
    const stored = JSON.parse(localStorage.getItem(INSTITUTIONS_STORAGE_KEY) ?? 'null') as StoredCatalog | null;
    return stored && Array.isArray(stored.items) && now - stored.at < MAX_AGE_MS ? stored.items : null;
  } catch {
    return null;
  }
}
