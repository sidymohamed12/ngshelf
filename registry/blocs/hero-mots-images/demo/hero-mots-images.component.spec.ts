import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HeroMotsImagesComponent } from '../hero-mots-images.component';

describe('HeroMotsImagesComponent', () => {
  let fixture: ComponentFixture<HeroMotsImagesComponent>;
  let racine: HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(HeroMotsImagesComponent);
    for (const [nom, valeur] of Object.entries({
      titre: 'On bâtit {} en terre {}',
      images: [{ src: 'a.jpg', alt: 'Mur' }],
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

  it('place les photos dans le titre et oublie les marques sans photo', async () => {
    await monter({ niveauTitre: 1 });
    expect(racine.querySelectorAll('h1 img')).toHaveLength(1);
    expect(racine.querySelector('h1')?.textContent?.replace(/\s+/g, ' ').trim()).toBe(
      'On bâtit en terre',
    );
  });

  let signaler: (entrees: { isIntersecting: boolean }[]) => void;

  beforeEach(() => {
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(rappel: typeof signaler) {
          signaler = rappel;
        }
        observe = vi.fn();
        disconnect = vi.fn();
      },
    );
  });
  afterEach(() => vi.unstubAllGlobals());

  it('se replie hors de l’écran et rejoue en y revenant', async () => {
    await monter();
    const cachee = (): boolean => racine.querySelector('[data-cache]') !== null;
    signaler([{ isIntersecting: false }]);
    await fixture.whenStable();
    expect(cachee()).toBe(true);
    signaler([{ isIntersecting: true }]);
    await fixture.whenStable();
    expect(cachee()).toBe(false);
  });
});
