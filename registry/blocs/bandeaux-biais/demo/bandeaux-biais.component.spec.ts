import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BandeauxBiaisComponent } from '../bandeaux-biais.component';

const LIGNES = [{ mots: ['Terre', 'Feu'] }, { mots: ['Samedi'] }];
const TOUR = 400;

describe('BandeauxBiaisComponent', () => {
  let fixture: ComponentFixture<BandeauxBiaisComponent>;
  let racine: HTMLElement;
  let rappels: Map<number, FrameRequestCallback>;
  let horloge: number;

  beforeEach(() => {
    rappels = new Map();
    horloge = 0;
    let numero = 0;
    vi.stubGlobal('IntersectionObserver', undefined);
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((rappel) => {
      rappels.set(++numero, rappel);
      return numero;
    });
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation((n) => void rappels.delete(n));
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(TOUR);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(BandeauxBiaisComponent);
    for (const [nom, valeur] of Object.entries({ lignes: LIGNES, ...entrees })) {
      fixture.componentRef.setInput(nom, valeur);
    }
    racine = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  }
  function avancer(images: number): void {
    for (let i = 0; i < images; i++) {
      horloge += 20;
      const enCours = [...rappels.values()];
      rappels.clear();
      for (const rappel of enCours) rappel(horloge);
    }
  }
  const places = (): number[] =>
    [...racine.querySelectorAll<HTMLElement>('[aria-hidden="true"] > div > div')].map((ruban) =>
      Number(/translate3d\(([\d.-]+)px/.exec(ruban.style.transform)?.[1]),
    );

  it('lit les mots une seule fois aux lecteurs d’écran', async () => {
    await monter();
    expect(racine.querySelector('p')?.textContent?.trim()).toBe('Terre, Feu, Samedi');
  });

  it('glisse en sens contraires, sans jamais laisser de vide', async () => {
    await monter({ vitesse: 100 });
    avancer(26);
    const [premiere = 0, seconde = 0] = places();
    expect(premiere).toBeLessThan(-20);
    expect(seconde).toBeCloseTo(-TOUR - premiere, 0);
    avancer(400);
    for (const place of places()) {
      expect(place).toBeLessThanOrEqual(0);
      expect(place).toBeGreaterThanOrEqual(-TOUR);
    }
  });

  it('s’arrête en pause et repart', async () => {
    await monter();
    avancer(5);
    racine.querySelector('button')?.click();
    await fixture.whenStable();
    const arretees = places();
    avancer(10);
    expect(places()).toEqual(arretees);
    racine.querySelector('button')?.click();
    await fixture.whenStable();
    avancer(10);
    expect(places()).not.toEqual(arretees);
  });

  it('reste immobile et sans bouton quand les animations sont coupées', async () => {
    await monter({ animations: false });
    expect(racine.querySelector('button')).toBeNull();
    const depart = places();
    avancer(10);
    expect(places()).toEqual(depart);
  });
});
