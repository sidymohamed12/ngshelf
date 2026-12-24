import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AccordeonInondeComponent } from '../accordeon-inonde.component';

describe('AccordeonInondeComponent', () => {
  let fixture: ComponentFixture<AccordeonInondeComponent>;
  let racine: HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(AccordeonInondeComponent);
    for (const [nom, valeur] of Object.entries({
      lignes: ['Pain', 'Sel'].map((titre) => ({ titre, texte: 'x' })),
      ...entrees,
    })) {
      fixture.componentRef.setInput(nom, valeur);
    }
    racine = fixture.nativeElement as HTMLElement;
    document.body.append(racine);
    await fixture.whenStable();
  }
  afterEach(() => {
    racine.remove();
    vi.restoreAllMocks();
  });

  const boutons = (): HTMLButtonElement[] => [...racine.querySelectorAll('button')];

  it('ouvre une ligne à la fois et la referme', async () => {
    await monter();
    boutons()[1]?.click();
    await fixture.whenStable();
    expect(fixture.componentInstance.ouverte()).toBe(1);
    expect(boutons().map((un) => un.getAttribute('aria-expanded'))).toEqual(['false', 'true']);
    boutons()[1]?.click();
    expect(fixture.componentInstance.ouverte()).toBe(-1);
  });

  it('fait partir la couleur du point touché', async () => {
    await monter();
    boutons()[0]?.dispatchEvent(new MouseEvent('click', { detail: 1, clientX: 40, clientY: 12 }));
    const ligne = racine.querySelector<HTMLElement>('[data-ligne]');
    expect(ligne?.style.getPropertyValue('--x')).toBe('40px');
    expect(ligne?.style.getPropertyValue('--y')).toBe('12px');
  });
});
