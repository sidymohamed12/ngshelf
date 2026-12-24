import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TarifsPodiumComponent } from '../tarifs-podium.component';

describe('TarifsPodiumComponent', () => {
  let fixture: ComponentFixture<TarifsPodiumComponent>;
  let racine: HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(TarifsPodiumComponent);
    for (const [nom, valeur] of Object.entries({
      titre: 'Tarifs',
      formules: ['A', 'B', 'C'].map((nom) => ({
        nom,
        prix: '1 €',
        detail: 'x',
        action: 'Choisir',
        lien: '#',
      })),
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

  it('monte la formule choisie', async () => {
    await monter();
    racine.querySelectorAll('button')[2]?.click();
    await fixture.whenStable();
    const montees = [...racine.querySelectorAll('li')].map((marche) =>
      marche.hasAttribute('data-choisie'),
    );
    expect(montees).toEqual([false, false, true]);
    expect(fixture.componentInstance.choisie()).toBe(2);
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
