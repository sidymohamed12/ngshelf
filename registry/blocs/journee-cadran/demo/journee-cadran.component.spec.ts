import { ComponentFixture, TestBed } from '@angular/core/testing';
import { JourneeCadranComponent } from '../journee-cadran.component';

describe('JourneeCadranComponent', () => {
  let fixture: ComponentFixture<JourneeCadranComponent>;
  let racine: HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(JourneeCadranComponent);
    for (const [nom, valeur] of Object.entries({
      titre: 'Journée',
      moments: [
        { heure: '06:30', titre: 'Ouvrir', texte: 'x' },
        { heure: '08:00', titre: 'Moudre', texte: 'x' },
        { heure: '12:00', titre: 'Manger', texte: 'x' },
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

  it('écrit le trajet des aiguilles en minutes', async () => {
    await monter();
    const minutes =
      racine.querySelector<HTMLElement>('[style*="--m"]')?.style.getPropertyValue('--m') ?? '';
    expect(minutes).toContain('390');
    expect(minutes).toContain('* 90');
    expect(minutes).toContain('* 240');
    expect(racine.querySelectorAll('li')).toHaveLength(3);
  });
});
