import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import {
  INSTITUTIONS_STORAGE_KEY,
  InstitutionCatalogService,
  PLUGGY_STATUS_URL,
  findInstitution,
  normalizeInstitution,
  toInstitutions,
} from './institution-catalog.service';

const itau = { id: '601', name: 'Itaú Unibanco', logoUrl: 'https://cdn.pluggy.ai/assets/connector-icons/201.svg' };
const nubank = { id: '612', name: 'Nubank', logoUrl: 'https://cdn.pluggy.ai/assets/connector-icons/212.svg' };

describe('normalizeInstitution', () => {
  it('ignora acentos, caixa e o que não é letra ou número', () => {
    expect(normalizeInstitution(' Itaú Unibanco ')).toBe('itauunibanco');
    expect(normalizeInstitution(null)).toBe('');
  });
});

describe('toInstitutions', () => {
  it('descarta sem logo, não repete nome e ordena', () => {
    const result = toInstitutions([
      { pluggy_id: 612, name: 'Nubank', logo_url: nubank.logoUrl },
      { pluggy_id: 601, name: 'Itaú Unibanco', logo_url: itau.logoUrl },
      { pluggy_id: 212, name: 'Nubank', logo_url: 'outra.svg' },
      { pluggy_id: 1, name: 'Sem logo', logo_url: null },
    ]);
    expect(result).toEqual([itau, nubank]);
  });
});

describe('findInstitution', () => {
  it('acha pelo nome igual ou pelo começo do nome', () => {
    expect(findInstitution([itau, nubank], 'NUBANK')).toBe(nubank);
    expect(findInstitution([itau, nubank], 'Itau')).toBe(itau);
  });

  it('não acha com nome vazio, curto demais ou desconhecido', () => {
    expect(findInstitution([itau, nubank], '')).toBeNull();
    expect(findInstitution([itau, nubank], 'I')).toBeNull();
    expect(findInstitution([itau, nubank], 'Banco Imaginário')).toBeNull();
  });
});

describe('InstitutionCatalogService', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.removeItem(INSTITUTIONS_STORAGE_KEY);
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
    localStorage.removeItem(INSTITUTIONS_STORAGE_KEY);
  });

  it('carrega uma vez da página de status e guarda no localStorage', () => {
    const service = TestBed.inject(InstitutionCatalogService);
    service.load();
    service.load();

    const req = http.expectOne(PLUGGY_STATUS_URL);
    expect(req.request.headers.has('Authorization')).toBe(false);
    req.flush({ institutions: [{ pluggy_id: 612, name: 'Nubank', logo_url: nubank.logoUrl }] });

    expect(service.logoFor('nubank')).toBe(nubank.logoUrl);
    expect(JSON.parse(localStorage.getItem(INSTITUTIONS_STORAGE_KEY) ?? '{}').items).toEqual([nubank]);
  });

  it('usa o catálogo guardado há menos de um dia, sem buscar de novo', () => {
    localStorage.setItem(INSTITUTIONS_STORAGE_KEY, JSON.stringify({ at: Date.now(), items: [nubank] }));
    const service = TestBed.inject(InstitutionCatalogService);
    service.load();
    expect(service.logoFor('Nubank')).toBe(nubank.logoUrl);
  });

  it('fica sem logos quando a página de status falha', () => {
    const service = TestBed.inject(InstitutionCatalogService);
    service.load();
    http.expectOne(PLUGGY_STATUS_URL).flush(null, { status: 500, statusText: 'erro' });
    expect(service.logoFor('Nubank')).toBeNull();
  });
});
