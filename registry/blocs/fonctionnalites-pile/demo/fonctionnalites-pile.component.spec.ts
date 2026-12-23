import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FonctionnalitesPileComponent } from '../fonctionnalites-pile.component';

const FICHES = ['A', 'B', 'C'].map((titre) => ({ titre, texte: 'Texte', image: titre + '.jpg' }));

describe('FonctionnalitesPileComponent', () => {
  let fixture: ComponentFixture<FonctionnalitesPileComponent>;
  let racine: HTMLElement;
  let hauts: number[];
  let hauteur: number;

  beforeEach(() => {
    hauts = [0, 384, 1200];
    hauteur = 500;
    vi.stubGlobal('innerHeight', 768);
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((rappel) => {
      rappel(0);
      return 0;
    });
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(() => hauteur);
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: HTMLElement,
    ) {
      return new DOMRect(0, hauts[[...racine.querySelectorAll('li')].indexOf(this as never)], 9, 9);
    });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(FonctionnalitesPileComponent);
    racine = fixture.nativeElement as HTMLElement;
    for (const [nom, valeur] of Object.entries({ titre: 'Fiches', fiches: FICHES, ...entrees })) {
      fixture.componentRef.setInput(nom, valeur);
    }
    await fixture.whenStable();
    document.dispatchEvent(new Event('scroll'));
  }
  const lire = (nom: string): number[] =>
    [...racine.querySelectorAll<HTMLElement>('li')].map((place) =>
      Number.parseFloat(place.style.getPropertyValue(nom)),
    );

  it('incline la fiche qui arrive et fait reculer celle qu’elle recouvre', async () => {
    await monter({ inclinaison: 8 });
    // La deuxième est à mi-course, la troisième encore sous l'écran.
    expect(lire('--angle')).toEqual([-0.65, -4, 8]);
    expect(lire('--recul')).toEqual([0.9775, 1, 1]);
  });

  it('redresse la dernière fiche une fois posée', async () => {
    hauts = [0, 0, 0];
    await monter();
    expect(lire('--angle')[2]).toBe(0);
    expect(lire('--recul')).toEqual([0.91, 0.955, 1]);
  });

  it('n’empile pas des fiches plus hautes que l’écran', async () => {
    hauteur = 900;
    await monter();
    expect(racine.querySelector('ul')?.hasAttribute('data-empile')).toBe(false);
    expect(lire('--angle').every((angle) => angle === 0)).toBe(true);
  });

  it('reste une simple liste quand les animations sont coupées', async () => {
    await monter({ animations: false });
    expect(racine.querySelector('ul')?.hasAttribute('data-empile')).toBe(false);
    expect(lire('--recul')).toEqual([1, 1, 1]);
  });
});
