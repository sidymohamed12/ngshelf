import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FriseAnneesComponent } from '../frise-annees.component';

describe('FriseAnneesComponent', () => {
  let fixture: ComponentFixture<FriseAnneesComponent>;
  let racine: HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(FriseAnneesComponent);
    for (const [nom, valeur] of Object.entries({
      titre: 'Histoire',
      dates: [1968, 1984, 2026].map((annee) => ({
        annee,
        titre: 'T' + annee,
        texte: 'x',
        image: 'a.jpg',
      })),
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

  let hauts: number[];

  beforeEach(() => {
    hauts = [500, 1200, 1900];
    vi.stubGlobal('innerHeight', 800);
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: HTMLElement,
    ) {
      const rang = [...racine.querySelectorAll('li')].indexOf(this as HTMLLIElement);
      return new DOMRect(0, hauts[rang] ?? 0, 500, 700);
    });
  });
  afterEach(() => vi.unstubAllGlobals());
  const annee = (): string =>
    [...racine.querySelectorAll<HTMLElement>('p span[style]')]
      .map((rouleau) => rouleau.style.getPropertyValue('--chiffre'))
      .join('');
  async function defiler(de: number): Promise<void> {
    hauts = hauts.map((haut) => haut - de);
    document.dispatchEvent(new Event('scroll'));
    await fixture.whenStable();
  }

  it('montre l’année du récit qui passe le milieu de l’écran', async () => {
    await monter();
    expect(annee()).toBe('1968');
    await defiler(850);
    expect(annee()).toBe('1984');
    await defiler(700);
    expect(annee()).toBe('2026');
    await defiler(-700);
    expect(annee()).toBe('1984');
  });

  it('écrit la date de chaque récit et cache l’année géante aux lecteurs d’écran', async () => {
    await monter();
    const recits = [...racine.querySelectorAll('li')].map((recit) => recit.textContent ?? '');
    expect(recits.map((recit) => recit.includes('1984'))).toEqual([false, true, false]);
    expect(racine.querySelector('p span[style]')?.closest('[aria-hidden="true"]')).not.toBeNull();
  });
});
