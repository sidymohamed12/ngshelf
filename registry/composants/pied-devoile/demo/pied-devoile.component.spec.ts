import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PiedDevoileComponent } from '../pied-devoile.component';

describe('PiedDevoileComponent', () => {
  let fixture: ComponentFixture<PiedDevoileComponent>;
  let racine: HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(PiedDevoileComponent);
    for (const [nom, valeur] of Object.entries({
      marque: 'Halte',
      colonnes: [{ titre: 'Venir', liens: [{ libelle: 'Plan', href: '#p' }] }],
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
      () => new DOMRect(0, haut, 1000, 800),
    );
  });
  afterEach(() => vi.unstubAllGlobals());
  const attendre = (part: string): Promise<void> =>
    vi.waitFor(() => expect(racine.style.getPropertyValue('--p')).toBe(part), 4000);

  it('se découvre avec la page, puis se range en remontant', async () => {
    await monter();
    await attendre('0.0000');
    haut = 600;
    window.dispatchEvent(new Event('scroll'));
    await attendre('0.5000');
    haut = 200;
    window.dispatchEvent(new Event('scroll'));
    await attendre('1.0000');
    haut = 600;
    window.dispatchEvent(new Event('scroll'));
    await attendre('0.5000');
  });

  it('est entier d’emblée quand le mouvement est coupé', async () => {
    await monter({ animations: false });
    await attendre('1.0000');
    expect(racine.querySelector('footer p > span')?.textContent?.trim()).toBe('Halte');
  });
});
