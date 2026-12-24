import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PiedDefilantComponent } from '../pied-defilant.component';

describe('PiedDefilantComponent', () => {
  let fixture: ComponentFixture<PiedDefilantComponent>;
  let racine: HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(PiedDefilantComponent);
    for (const [nom, valeur] of Object.entries({
      marque: 'Tramontane',
      colonnes: [{ titre: 'Visiter', liens: [{ libelle: 'Les chais', href: '#c' }] }],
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
  const piste = (): HTMLElement | null => racine.querySelector('[aria-hidden] > div');
  const defiler = (vers: number): void => {
    haut = vers;
    window.dispatchEvent(new Event('scroll'));
  };

  beforeEach(() => {
    haut = 500;
    vi.stubGlobal('innerHeight', 1000);
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(
      () => new DOMRect(0, haut, 1000, 600),
    );
  });
  afterEach(() => vi.unstubAllGlobals());

  it('prend l’élan du défilement, puis s’arrête', async () => {
    await monter();
    defiler(500);
    expect(piste()?.style.transform).toBe('');
    defiler(400);
    await vi.waitFor(() => expect(piste()?.style.transform).toContain('translateX'), 4000);
    await vi.waitFor(() => expect(piste()?.style.transform).toMatch(/skewX\(0\.0\ddeg\)/), 4000);
  });

  it('reste fixe quand le mouvement est coupé', async () => {
    await monter({ animations: false });
    defiler(500);
    defiler(100);
    expect(piste()?.style.transform).toBe('');
    expect(racine.querySelectorAll('footer > p')[0]?.textContent?.trim()).toBe('Tramontane');
  });
});
