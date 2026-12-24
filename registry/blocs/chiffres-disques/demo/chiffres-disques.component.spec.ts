import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ChiffresDisquesComponent } from '../chiffres-disques.component';

describe('ChiffresDisquesComponent', () => {
  let fixture: ComponentFixture<ChiffresDisquesComponent>;
  let racine: HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(ChiffresDisquesComponent);
    for (const [nom, valeur] of Object.entries({
      titre: 'Récolte',
      mesures: [
        { valeur: 1600, libelle: 'a' },
        { valeur: 400, libelle: 'b', texte: '400 kg' },
      ],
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

  it('garde des surfaces proportionnelles aux valeurs', async () => {
    await monter();
    const tailles = [...racine.querySelectorAll('li')].map(({ style }) =>
      Number(style.getPropertyValue('--taille')),
    );
    expect(tailles).toEqual([1, 0.5]);
    expect(racine.querySelectorAll('li')[1]?.textContent).toContain('400 kg');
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
