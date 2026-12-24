import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ManifesteImagesComponent } from '../manifeste-images.component';

describe('ManifesteImagesComponent', () => {
  let fixture: ComponentFixture<ManifesteImagesComponent>;
  let racine: HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(ManifesteImagesComponent);
    for (const [nom, valeur] of Object.entries({
      morceaux: ['On plante des', { image: 'a.jpg', description: 'une forêt' }, 'arbres.'],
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

  let signaler: (entrees: Partial<IntersectionObserverEntry>[]) => void;

  beforeEach(() => {
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        observe = vi.fn();
        disconnect = vi.fn();
        constructor(rappel: (entrees: Partial<IntersectionObserverEntry>[]) => void) {
          signaler = rappel;
        }
      },
    );
  });
  afterEach(() => vi.unstubAllGlobals());
  const pieces = (): HTMLElement[] => [...racine.querySelectorAll<HTMLElement>('h2 > span')];

  it('garde la phrase lisible d’une traite, images décrites à leur place', async () => {
    await monter();
    expect(racine.querySelector('h2')?.textContent?.replace(/\s+/g, ' ').trim()).toBe(
      'On plante des arbres.',
    );
    expect(pieces()[3]?.querySelector('img')?.alt).toBe('une forêt');
  });

  it('fait entrer les mots par le bas et les fait sortir par le haut', async () => {
    await monter();
    const passer = (isIntersecting: boolean, top: number): string | undefined => {
      const target = pieces()[0] as HTMLElement;
      signaler([
        {
          target,
          isIntersecting,
          boundingClientRect: new DOMRect(0, top, 10, 10),
          rootBounds: new DOMRect(0, 80, 1000, 800),
        },
      ]);
      return target.dataset['etat'];
    };
    expect(passer(false, 950)).toBe('avant');
    expect(passer(true, 500)).toBe('ici');
    expect(passer(false, 20)).toBe('apres');
  });
});
