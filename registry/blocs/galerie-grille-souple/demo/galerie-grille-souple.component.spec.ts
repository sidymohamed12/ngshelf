import { ComponentFixture, TestBed } from '@angular/core/testing';
import { GalerieGrilleSoupleComponent } from '../galerie-grille-souple.component';

describe('GalerieGrilleSoupleComponent', () => {
  let fixture: ComponentFixture<GalerieGrilleSoupleComponent>;
  let racine: HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(GalerieGrilleSoupleComponent);
    for (const [nom, valeur] of Object.entries({
      titre: 'Galerie',
      photos: ['a', 'b', 'c', 'd', 'e', 'f'].map((src) => ({ src, alt: src, legende: src })),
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

  it('élargit la ligne et la colonne visées, puis se repose', async () => {
    await monter();
    const cases = racine.querySelectorAll('button');
    const grille = cases[0]?.parentElement as HTMLElement;
    cases[4]?.click();
    await fixture.whenStable();
    expect(cases[4]?.getAttribute('aria-pressed')).toBe('true');
    expect(racine.querySelectorAll('[data-voisine]')).toHaveLength(5);
    grille.dispatchEvent(new PointerEvent('pointerleave'));
    expect(fixture.componentInstance.actif()).toBe(-1);
  });

  let signaler: (entrees: { isIntersecting: boolean }[]) => void;

  beforeEach(() => {
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(rappel: typeof signaler) {
          signaler = rappel;
        }
        observe = vi.fn();
        disconnect = vi.fn();
      },
    );
  });
  afterEach(() => vi.unstubAllGlobals());

  it('se replie hors de l’écran et rejoue en y revenant', async () => {
    await monter();
    const cachee = (): boolean => racine.querySelector('[data-cache]') !== null;
    signaler([{ isIntersecting: false }]);
    await fixture.whenStable();
    expect(cachee()).toBe(true);
    signaler([{ isIntersecting: true }]);
    await fixture.whenStable();
    expect(cachee()).toBe(false);
  });
});
