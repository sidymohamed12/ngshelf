import { ComponentFixture, TestBed } from '@angular/core/testing';
import { LogosGraviteComponent } from '../logos-gravite.component';

const LOGOS = [
  { nom: 'Atlas', src: 'atlas.svg' },
  { nom: 'Kora' },
  { nom: 'Delta' },
  { nom: 'Fjord' },
];
const LARGEUR = 800;
const HAUTEUR = 600;
let mesurer: () => void;
const arreterMesure = vi.fn();

describe('LogosGraviteComponent', () => {
  let fixture: ComponentFixture<LogosGraviteComponent>;
  let racine: HTMLElement;

  beforeEach(() => {
    // Images d'animation jouées sur une horloge du test : le résultat ne dépend pas de la machine.
    let horloge = 0;
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((rappel) =>
      window.setTimeout(() => rappel((horloge += 16)), 0),
    );
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation((id) => window.clearTimeout(id));
    arreterMesure.mockClear();
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(rappel: () => void) {
          mesurer = rappel;
        }
        observe = vi.fn();
        disconnect = arreterMesure;
      },
    );
    vi.stubGlobal('IntersectionObserver', undefined);
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(LARGEUR);
    vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(HAUTEUR);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(LogosGraviteComponent);
    const toutes = { titre: 'Partenaires', logos: LOGOS, ...entrees };
    for (const [nom, valeur] of Object.entries(toutes)) fixture.componentRef.setInput(nom, valeur);
    racine = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  }

  it('nomme la section par son titre, h2 par défaut et h1 sur demande', async () => {
    await monter();
    const titre = racine.querySelector('h2');
    expect(racine.querySelector('section')?.getAttribute('aria-labelledby')).toBe(titre?.id);
    fixture.componentRef.setInput('niveauTitre', 1);
    await fixture.whenStable();
    expect(racine.querySelector('h1')).not.toBeNull();
  });

  const pastilles = (): HTMLElement[] => [...racine.querySelectorAll('li')];
  function centre(element: HTMLElement): { x: number; y: number; r: number } {
    const r = Number.parseFloat(element.style.getPropertyValue('--r'));
    const [x = 0, y = 0] = (
      /translate\(([-\d.]+)px, ([-\d.]+)px\)/.exec(element.style.transform) ?? []
    )
      .slice(1)
      .map(Number);
    return { x: x + r, y: y + r, r };
  }
  const images = async (nombre: number): Promise<void> => {
    for (let i = 0; i < nombre; i++) await new Promise((r) => requestAnimationFrame(r));
  };

  it('nomme chaque partenaire, avec ou sans image', async () => {
    await monter();
    expect(racine.querySelector('img')?.alt).toBe('Atlas');
    expect(pastilles()[1]?.textContent?.trim()).toBe('Kora');
  });

  it('fait tomber les pastilles sans qu’elles sortent ni se chevauchent', async () => {
    await monter();
    mesurer();
    const depart = pastilles().map((p) => centre(p).y);
    expect(Math.max(...depart)).toBeLessThan(0);
    await images(150);
    const corps = pastilles().map(centre);
    for (const { x, y, r } of corps) {
      expect(y).toBeGreaterThan(0);
      expect(y + r).toBeLessThanOrEqual(HAUTEUR + 1);
      expect(x - r).toBeGreaterThanOrEqual(-1);
      expect(x + r).toBeLessThanOrEqual(LARGEUR + 1);
    }
    corps.forEach((a, i) =>
      corps.slice(i + 1).forEach((b) => {
        expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan((a.r + b.r) * 0.95);
      }),
    );
  });

  it('range les pastilles en lignes, sans bouton, quand les animations sont coupées', async () => {
    await monter({ animations: false });
    expect(racine.querySelector('[data-actif]')).toBeNull();
    expect(racine.querySelector('button')).toBeNull();
    expect(pastilles().every((p) => !p.style.transform)).toBe(true);
  });

  it('arrête la mesure à la destruction', async () => {
    await monter();
    fixture.destroy();
    expect(arreterMesure).toHaveBeenCalled();
  });
});
