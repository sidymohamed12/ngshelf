import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CartesAJeterComponent } from '../cartes-a-jeter.component';

describe('CartesAJeterComponent', () => {
  let fixture: ComponentFixture<CartesAJeterComponent>;
  let racine: HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(CartesAJeterComponent);
    for (const [nom, valeur] of Object.entries({
      libelle: 'Balades',
      cartes: ['A', 'B'].map((titre) => ({ titre, texte: 'x', image: titre + '.jpg' })),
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

  const cartes = (): HTMLElement[] => [...racine.querySelectorAll<HTMLElement>('article')];
  const geste = async (dx: number): Promise<void> => {
    const carte = racine.querySelector('[data-dessus]');
    carte?.dispatchEvent(new MouseEvent('pointerdown', { clientX: 100, clientY: 100 }));
    carte?.dispatchEvent(new MouseEvent('pointermove', { clientX: 100 + dx, clientY: 100 }));
    // Un geste lent : seule la distance compte.
    await new Promise((fini) => setTimeout(fini, 120));
    carte?.dispatchEvent(new MouseEvent('pointerup', { clientX: 100 + dx, clientY: 100 }));
    await fixture.whenStable();
  };

  it('jette la carte tirée assez loin et la rappelle', async () => {
    await monter();
    const trier = vi.fn();
    fixture.componentInstance.trier.subscribe(trier);
    await geste(20);
    expect(trier).not.toHaveBeenCalled();
    await geste(-160);
    expect(trier).toHaveBeenCalledWith({ rang: 0, garde: false });
    expect(cartes()[0]?.hasAttribute('data-jetee')).toBe(true);
    expect(cartes()[1]?.hasAttribute('data-dessus')).toBe(true);
    racine.querySelectorAll('button')[1]?.click();
    await fixture.whenStable();
    expect(cartes()[0]?.hasAttribute('data-dessus')).toBe(true);
  });

  it('se trie aussi aux boutons, jusqu’à la fin', async () => {
    await monter();
    const garder = racine.querySelectorAll('button')[2];
    garder?.click();
    garder?.click();
    garder?.click();
    await fixture.whenStable();
    expect(cartes().every((carte) => carte.hasAttribute('data-jetee'))).toBe(true);
    expect(racine.querySelector('[role="status"]')?.textContent).toContain('triées');
  });
});
