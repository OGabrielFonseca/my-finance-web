import { of, throwError } from 'rxjs';

import type { PageResponse } from '../../data/page';
import { LookupService } from './lookup.service';

const page = (items: string[]): PageResponse<string> => ({
  items,
  page: 0,
  size: 100,
  totalItems: items.length,
  totalPages: 1,
});

describe('LookupService', () => {
  it('carrega uma vez só', () => {
    const loader = vi.fn(() => of(page(['a', 'b'])));
    const lookup = new LookupService(loader);

    lookup.ensureLoaded();
    lookup.ensureLoaded();

    expect(loader).toHaveBeenCalledTimes(1);
    expect(lookup.items()).toEqual(['a', 'b']);
    expect(lookup.loaded()).toBe(true);
  });

  it('invalidate recarrega se já estava carregado', () => {
    const loader = vi
      .fn()
      .mockReturnValueOnce(of(page(['a'])))
      .mockReturnValueOnce(of(page(['a', 'c'])));
    const lookup = new LookupService<string>(loader);
    lookup.ensureLoaded();

    lookup.invalidate();

    expect(loader).toHaveBeenCalledTimes(2);
    expect(lookup.items()).toEqual(['a', 'c']);
  });

  it('invalidate não carrega se ninguém pediu ainda', () => {
    const loader = vi.fn(() => of(page([])));
    new LookupService(loader).invalidate();
    expect(loader).not.toHaveBeenCalled();
  });

  it('erro permite tentar de novo', () => {
    const loader = vi
      .fn()
      .mockReturnValueOnce(throwError(() => new Error('x')))
      .mockReturnValueOnce(of(page(['a'])));
    const lookup = new LookupService<string>(loader);

    lookup.ensureLoaded();
    lookup.ensureLoaded();

    expect(loader).toHaveBeenCalledTimes(2);
    expect(lookup.items()).toEqual(['a']);
  });

  it('junta todas as páginas', () => {
    const loader = vi.fn((index: number) =>
      of({ items: index === 0 ? ['a', 'b'] : ['c'], page: index, size: 2, totalItems: 3, totalPages: 2 }),
    );
    const lookup = new LookupService<string>(loader);

    lookup.ensureLoaded();

    expect(loader).toHaveBeenCalledTimes(2);
    expect(lookup.items()).toEqual(['a', 'b', 'c']);
  });
});
