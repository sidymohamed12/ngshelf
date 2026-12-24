import { ComponentFixture, TestBed } from '@angular/core/testing';
import { GaleriePersiennesComponent } from '../galerie-persiennes.component';

describe('GaleriePersiennesComponent', () => {
  let fixture: ComponentFixture<GaleriePersiennesComponent>;
  let racine: HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(GaleriePersiennesComponent);
    for (const [nom, valeur] of Object.entries({
      titre: 'Carnet',
      lames: 3,
      photos: ['a', 'b', 'c'].map((nom) => ({ image: nom + '.jpg', legende: nom.toUpperCase() })),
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

  const scene = (): HTMLElement | null => racine.querySelector<HTMLElement>('[aria-hidden="true"]');
  /** Photo portée par chaque face de la première lame. */
  const faces = (): Record<string, string | null> =>
    Object.fromEntries(
      [...(scene()?.querySelector('[style*="--i"]')?.children ?? [])].map((face) => [
        (face as HTMLElement).style.getPropertyValue('--face'),
        face.querySelector('img')?.getAttribute('src') ?? null,
      ]),
    );
  async function cliquer(nom: string): Promise<void> {
    racine.querySelector<HTMLElement>(`[aria-label="${nom}"]`)?.click();
    await fixture.whenStable();
  }

  it('pose la photo suivante sur la face cachée avant de pivoter', async () => {
    await monter();
    expect(faces()).toEqual({ 0: 'a.jpg' });
    await cliquer('Photo suivante');
    expect(scene()?.style.getPropertyValue('--tour')).toBe('1');
    expect(faces()).toEqual({ 0: 'a.jpg', 1: 'b.jpg' });
  });

  it('pivote dans l’autre sens en revenant en arrière', async () => {
    await monter();
    await cliquer('Photo précédente');
    expect(scene()?.style.getPropertyValue('--tour')).toBe('-1');
    expect(faces()).toEqual({ 0: 'a.jpg', 3: 'c.jpg' });
    expect(racine.querySelector('[data-etat="ici"]')?.textContent?.trim()).toBe('C');
  });
});
