import { ComponentFixture, TestBed } from '@angular/core/testing';
import { LogosVitesseComponent } from '../logos-vitesse.component';

describe('LogosVitesseComponent', () => {
  let fixture: ComponentFixture<LogosVitesseComponent>;
  let racine: HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(LogosVitesseComponent);
    for (const [nom, valeur] of Object.entries({
      titre: 'Partenaires',
      logos: ['A', 'B', 'C', 'D'].map((nom) => ({ nom, trace: 'M0 0h24v24H0Z' })),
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
    haut = 800;
    vi.stubGlobal('innerHeight', 1000);
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(
      () => new DOMRect(0, haut, 1000, 400),
    );
  });
  afterEach(() => vi.unstubAllGlobals());

  it('glisse avec la page puis se redresse', async () => {
    await monter({ course: 1 });
    await vi.waitFor(() => expect(racine.style.getPropertyValue('--x')).toBe('500.0px'), 4000);
    haut = 300;
    window.dispatchEvent(new Event('scroll'));
    await vi.waitFor(
      () =>
        expect(
          Math.abs(Number.parseFloat(racine.style.getPropertyValue('--penche'))),
        ).toBeGreaterThan(1),
      4000,
    );
    await vi.waitFor(
      () => expect(Number.parseFloat(racine.style.getPropertyValue('--x'))).toBeCloseTo(0, 0),
      4000,
    );
    await vi.waitFor(
      () =>
        expect(Math.abs(Number.parseFloat(racine.style.getPropertyValue('--penche')))).toBeLessThan(
          0.1,
        ),
      4000,
    );
  });

  it('ne lit chaque logo qu’une fois, et le pose en grille sans mouvement', async () => {
    await monter({ animations: false });
    expect(racine.querySelectorAll('li:not([aria-hidden])')).toHaveLength(4);
    expect(racine.querySelector('section')?.hasAttribute('data-fige')).toBe(true);
  });
});
