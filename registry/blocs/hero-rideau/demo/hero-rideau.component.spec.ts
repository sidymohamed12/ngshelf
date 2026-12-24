import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HeroRideauComponent } from '../hero-rideau.component';

describe('HeroRideauComponent', () => {
  let fixture: ComponentFixture<HeroRideauComponent>;
  let racine: HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(HeroRideauComponent);
    for (const [nom, valeur] of Object.entries({
      lignes: ['Une maison', 'sous les pins'],
      image: 'a.jpg',
      description: 'Une forêt',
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

  it('découpe la photo en lames et ne la décrit qu’une fois', async () => {
    await monter({ lames: 6 });
    expect(racine.querySelectorAll('img')).toHaveLength(6);
    expect(racine.querySelectorAll('[role="img"][aria-label="Une forêt"]')).toHaveLength(1);
    expect([...racine.querySelectorAll('img')].every((photo) => photo.alt === '')).toBe(true);
  });
});
