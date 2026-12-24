import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FonctionnalitesDistributionComponent } from '../fonctionnalites-distribution.component';

describe('FonctionnalitesDistributionComponent', () => {
  let fixture: ComponentFixture<FonctionnalitesDistributionComponent>;
  let racine: HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(FonctionnalitesDistributionComponent);
    for (const [nom, valeur] of Object.entries({
      titre: 'Atouts',
      cartes: ['A', 'B', 'C', 'D'].map((nom) => ({ nom, texte: 'Texte ' + nom })),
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

  let haut: number;

  beforeEach(() => {
    haut = 0;
    vi.stubGlobal('innerHeight', 1000);
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(
      () => new DOMRect(0, haut, 1000, 4000),
    );
  });
  afterEach(() => vi.unstubAllGlobals());
  async function defiler(vers: number, avancement: number): Promise<void> {
    haut = -vers;
    window.dispatchEvent(new Event('scroll'));
    await vi.waitFor(
      () => expect(Number(racine.style.getPropertyValue('--p'))).toBeCloseTo(avancement, 3),
      4000,
    );
  }

  it('suit le défilement dans les deux sens', async () => {
    await monter();
    await defiler(1500, 0.5);
    await defiler(3000, 1);
    await defiler(0, 0);
  });

  it('pose la section à plat quand le mouvement est coupé', async () => {
    await monter({ animations: false });
    expect(racine.querySelector('section')?.hasAttribute('data-fige')).toBe(true);
  });

  it('mesure le trajet de chaque carte depuis le paquet', async () => {
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(1000);
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(200);
    await monter();
    const places = [...racine.querySelectorAll<HTMLElement>('li')];
    expect(places).toHaveLength(4);
    expect(places[0]?.style.getPropertyValue('--x')).toBe('400px');
  });
});
