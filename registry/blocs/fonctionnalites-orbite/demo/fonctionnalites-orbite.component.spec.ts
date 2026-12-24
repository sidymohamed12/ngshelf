import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FonctionnalitesOrbiteComponent } from '../fonctionnalites-orbite.component';

describe('FonctionnalitesOrbiteComponent', () => {
  let fixture: ComponentFixture<FonctionnalitesOrbiteComponent>;
  let racine: HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(FonctionnalitesOrbiteComponent);
    for (const [nom, valeur] of Object.entries({
      titre: 'Un sac',
      elements: ['A', 'B', 'C', 'D'].map((nom) => ({ nom, image: 'a.jpg' })),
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

  it('nomme chaque élément en texte', async () => {
    await monter();
    const noms = [...racine.querySelectorAll('li')].map((li) => li.textContent?.trim());
    expect(noms).toEqual(['A', 'B', 'C', 'D']);
  });
});
