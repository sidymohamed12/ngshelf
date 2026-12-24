import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ChiffresRouleauxComponent } from '../chiffres-rouleaux.component';

describe('ChiffresRouleauxComponent', () => {
  let fixture: ComponentFixture<ChiffresRouleauxComponent>;
  let racine: HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(ChiffresRouleauxComponent);
    for (const [nom, valeur] of Object.entries({
      titre: 'Bilan',
      chiffres: [
        { valeur: '96 %', libelle: 'locaux' },
        { valeur: '12', libelle: 'cuisiniers' },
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

  let signaler: (entrees: { target: Element; isIntersecting: boolean }[]) => void;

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

  it('se vide hors de l’écran et se compose en y entrant', async () => {
    await monter();
    const ligne = racine.querySelector('li') as Element;
    signaler([{ target: ligne, isIntersecting: false }]);
    await fixture.whenStable();
    expect(ligne.hasAttribute('data-vide')).toBe(true);
    signaler([{ target: ligne, isIntersecting: true }]);
    await fixture.whenStable();
    expect(ligne.hasAttribute('data-vide')).toBe(false);
  });

  it('ne fait rouler que les chiffres et lit la valeur entière', async () => {
    await monter({ animations: false });
    const ligne = racine.querySelector('li');
    expect(ligne?.querySelectorAll('[style*="--v"]')).toHaveLength(2);
    expect(ligne?.querySelector('p > span')?.textContent).toBe('96 %');
  });
});
