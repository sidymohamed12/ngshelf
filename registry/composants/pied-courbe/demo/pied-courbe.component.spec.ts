import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PiedCourbeComponent } from '../pied-courbe.component';

describe('PiedCourbeComponent', () => {
  let fixture: ComponentFixture<PiedCourbeComponent>;
  let racine: HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(PiedCourbeComponent);
    for (const [nom, valeur] of Object.entries({
      marque: 'Louve',
      liens: [{ libelle: 'Horaires', href: '#h' }],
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
    haut = 1000;
    vi.stubGlobal('innerHeight', 1000);
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(
      () => new DOMRect(0, haut, 1000, 600),
    );
  });
  afterEach(() => vi.unstubAllGlobals());
  const bord = (): number =>
    Number(/^M0 (-?[\d.]+)/.exec(racine.querySelector('path')?.getAttribute('d') ?? '')?.[1]);

  it('arrive bombé puis s’aplatit', async () => {
    await monter({ bombe: 100 });
    await vi.waitFor(() => expect(bord()).toBeCloseTo(100, 0), 4000);
    haut = 400;
    window.dispatchEvent(new Event('scroll'));
    await vi.waitFor(() => expect(bord()).toBe(0), 4000);
  });

  it('a un bord droit quand le mouvement est coupé', async () => {
    await monter({ animations: false });
    await vi.waitFor(() => expect(racine.style.getPropertyValue('--vu')).toBe('1.000'), 4000);
    expect(bord()).toBe(0);
  });
});
