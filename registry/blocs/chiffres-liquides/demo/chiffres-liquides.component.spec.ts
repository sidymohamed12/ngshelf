import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ChiffresLiquidesComponent } from '../chiffres-liquides.component';

const CHIFFRES = [{ valeur: '50 %', niveau: 50, libelle: 'à moitié plein' }];

describe('ChiffresLiquidesComponent', () => {
  let fixture: ComponentFixture<ChiffresLiquidesComponent>;
  let racine: HTMLElement;
  let rappels: Map<number, FrameRequestCallback>;
  let horloge: number;
  let entrer: () => void;

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    rappels = new Map();
    horloge = 0;
    let numero = 0;
    vi.stubGlobal('requestAnimationFrame', (rappel: FrameRequestCallback) => {
      rappels.set(++numero, rappel);
      return numero;
    });
    vi.stubGlobal('cancelAnimationFrame', (n: number) => void rappels.delete(n));
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        readonly #cibles: Element[] = [];
        constructor(rappel: (entrees: unknown[]) => void) {
          entrer = () => rappel(this.#cibles.map((target) => ({ target, isIntersecting: true })));
        }
        observe(cible: Element): void {
          this.#cibles.push(cible);
        }
        unobserve = vi.fn();
        disconnect = vi.fn();
      },
    );
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(ChiffresLiquidesComponent);
    for (const [nom, valeur] of Object.entries({ titre: 'Eau', chiffres: CHIFFRES, ...entrees })) {
      fixture.componentRef.setInput(nom, valeur);
    }
    racine = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
    TestBed.tick();
  }
  function avancer(images: number): void {
    for (let i = 0; i < images; i++) {
      horloge += 16;
      const enCours = [...rappels.values()];
      rappels.clear();
      for (const rappel of enCours) rappel(horloge);
    }
  }
  const liquide = (): HTMLElement => racine.querySelector('[aria-hidden="true"]') as HTMLElement;
  /** Hauteurs de la surface, en pourcentage depuis le haut. */
  const surface = (): number[] =>
    [...liquide().style.clipPath.matchAll(/[\d.]+%? ([\d.]+)%/g)]
      .slice(0, -2)
      .map((m) => Number(m[1]));

  it('attend d’être visible, monte en clapotant, puis s’arrête à son niveau', async () => {
    await monter();
    expect(surface().every((y) => y === 100)).toBe(true);
    entrer();
    vi.advanceTimersByTime(1000);
    avancer(12);
    expect(Math.max(...surface()) - Math.min(...surface())).toBeGreaterThan(1);
    avancer(1500);
    expect(surface().every((y) => y === 50)).toBe(true);
    expect(rappels.size).toBe(0);
  });

  it('laisse le niveau au CSS quand les animations sont coupées', async () => {
    await monter({ animations: false });
    expect(liquide().style.clipPath).toBe('');
    expect(liquide().style.getPropertyValue('--niveau')).toBe('0.5');
  });

  it('ne lit la valeur qu’une fois aux lecteurs d’écran', async () => {
    await monter();
    const lus = [...racine.querySelectorAll('li span:not([aria-hidden])')];
    expect(lus.map((lu) => lu.textContent)).toEqual(['50 %']);
  });
});
