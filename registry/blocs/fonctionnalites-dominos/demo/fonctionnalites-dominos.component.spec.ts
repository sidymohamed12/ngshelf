import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FonctionnalitesDominosComponent } from '../fonctionnalites-dominos.component';

describe('FonctionnalitesDominosComponent', () => {
  let fixture: ComponentFixture<FonctionnalitesDominosComponent>;
  let racine: HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(FonctionnalitesDominosComponent);
    for (const [nom, valeur] of Object.entries({
      titre: 'Atouts',
      atouts: ['A', 'B'].map((titre) => ({ titre, texte: 'x' })),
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
