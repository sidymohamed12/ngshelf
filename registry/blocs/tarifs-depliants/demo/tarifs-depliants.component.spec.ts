import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TarifsDepliantsComponent } from '../tarifs-depliants.component';

describe('TarifsDepliantsComponent', () => {
  let fixture: ComponentFixture<TarifsDepliantsComponent>;
  let racine: HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(TarifsDepliantsComponent);
    for (const [nom, valeur] of Object.entries({
      titre: 'Formules',
      formules: ['A', 'B'].map((nom) => ({
        nom,
        prix: '12 €',
        unite: 'par mois',
        inclus: ['x'],
        action: { libelle: 'Choisir', href: '#' + nom },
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

  let signaler: (entrees: { target: Element; isIntersecting: boolean }[]) => void;

  beforeEach(() => {
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        observe = vi.fn();
        disconnect = vi.fn();
        constructor(rappel: typeof signaler) {
          signaler = rappel;
        }
      },
    );
  });
  afterEach(() => vi.unstubAllGlobals());

  it('se déplie à l’écran, se replie en sortant et s’ouvre au clavier', async () => {
    await monter();
    const target = racine.querySelector('li') as HTMLElement;
    signaler([{ target, isIntersecting: false }]);
    expect(target.hasAttribute('data-plie')).toBe(true);
    signaler([{ target, isIntersecting: true }]);
    expect(target.hasAttribute('data-plie')).toBe(false);
    signaler([{ target, isIntersecting: false }]);
    target.querySelector('a')?.focus();
    expect(target.hasAttribute('data-plie')).toBe(false);
  });

  it('nomme la formule dans chaque lien', async () => {
    await monter();
    const noms = [...racine.querySelectorAll('a')].map((lien) => lien.getAttribute('aria-label'));
    expect(noms).toEqual(['Choisir, A', 'Choisir, B']);
  });
});
