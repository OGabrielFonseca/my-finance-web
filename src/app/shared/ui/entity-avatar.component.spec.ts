import { TestBed } from '@angular/core/testing';

import { EntityAvatarComponent, initials } from './entity-avatar.component';

describe('initials', () => {
  it('usa a primeira letra das duas primeiras palavras', () => {
    expect(initials('Mercado Livre Brasil')).toBe('ML');
  });

  it('usa uma letra quando o nome tem uma palavra', () => {
    expect(initials('uber')).toBe('U');
  });

  it('mostra ? sem nome', () => {
    expect(initials('  ')).toBe('?');
    expect(initials(null)).toBe('?');
  });
});

describe('EntityAvatarComponent', () => {
  function render(inputs: Record<string, unknown>) {
    const fixture = TestBed.createComponent(EntityAvatarComponent);
    for (const [key, value] of Object.entries(inputs)) fixture.componentRef.setInput(key, value);
    fixture.detectChanges();
    return fixture;
  }

  it('mostra o logo quando há imageUrl', () => {
    const el: HTMLElement = render({ name: 'Nubank', imageUrl: 'https://cdn.example/nu.svg' }).nativeElement;
    expect(el.querySelector('img')?.getAttribute('src')).toBe('https://cdn.example/nu.svg');
  });

  it('cai para o ícone quando o logo falha', () => {
    const fixture = render({ name: 'Nubank', imageUrl: 'https://cdn.example/nu.svg', icon: 'pi pi-wallet' });
    fixture.nativeElement.querySelector('img').dispatchEvent(new Event('error'));
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('img')).toBeNull();
    expect(fixture.nativeElement.querySelector('i.pi-wallet')).not.toBeNull();
  });

  it('mostra as iniciais sem logo nem ícone', () => {
    const el: HTMLElement = render({ name: 'Supermercado Bairro' }).nativeElement;
    expect(el.textContent?.trim()).toBe('SB');
  });
});
