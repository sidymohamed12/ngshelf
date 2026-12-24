import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AppelPortesComponent } from '../appel-portes.component';

describe('AppelPortesComponent', () => {
  let fixture: ComponentFixture<AppelPortesComponent>;
  let racine: HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(AppelPortesComponent);
    for (const [nom, valeur] of Object.entries({
      titre: 'La table',
      gauche: 'Entrez',
      droite: 'donc',
      image: 'a.jpg',
      action: 'Réserver',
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

  it('ouvre les portes quand le lien reçoit le focus', async () => {
    await monter();
    await defiler(0, 0);
    const scrollBy = vi.fn();
    vi.stubGlobal('scrollBy', scrollBy);
    racine.querySelector('a')?.dispatchEvent(new Event('focus'));
    expect(scrollBy).toHaveBeenCalledWith({ top: 1800, behavior: 'instant' });
  });
});
