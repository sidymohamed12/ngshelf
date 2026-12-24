import { ComponentFixture, TestBed } from '@angular/core/testing';
import { GalerieTunnelComponent } from '../galerie-tunnel.component';

describe('GalerieTunnelComponent', () => {
  let fixture: ComponentFixture<GalerieTunnelComponent>;
  let racine: HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(GalerieTunnelComponent);
    for (const [nom, valeur] of Object.entries({
      titre: 'Album',
      photos: ['A', 'B', 'C'].map((legende) => ({ legende, image: 'a.jpg' })),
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

  it('décrit chaque photo et la place autour du titre', async () => {
    await monter();
    const photos = [...racine.querySelectorAll('img')];
    expect(photos.map((photo) => photo.alt)).toEqual(['A', 'B', 'C']);
    const places = [...racine.querySelectorAll<HTMLElement>('li')].map((li) =>
      li.style.getPropertyValue('--x'),
    );
    expect(new Set(places).size).toBe(3);
  });
});
