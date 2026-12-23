import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { FormuleTarif, TarifsEventailComponent } from '../tarifs-eventail.component';

/** IntersectionObserver commandé par le test : `entrer` fait entrer tous les éléments observés dans l'écran. */
let entrer: () => void;
const deconnecter = vi.fn();
class ObservateurFactice {
  readonly #cibles = new Set<Element>();
  constructor(rappel: IntersectionObserverCallback) {
    entrer = () =>
      rappel(
        [...this.#cibles].map(
          (target) => ({ target, isIntersecting: true }) as unknown as IntersectionObserverEntry,
        ),
        this as unknown as IntersectionObserver,
      );
  }
  readonly observe = (cible: Element): void => void this.#cibles.add(cible);
  readonly unobserve = (cible: Element): void => void this.#cibles.delete(cible);
  readonly disconnect = deconnecter;
}

const FORMULES: readonly FormuleTarif[] = [
  { nom: 'Un', prixMensuel: 19, prixAnnuel: 9, avantages: ['A'], action: 'Choisir', route: '/un' },
  {
    nom: 'Deux',
    prixMensuel: 1200,
    avantages: ['B'],
    action: 'Prendre',
    route: '/deux',
    vedette: true,
    mention: 'Conseillé',
  },
];

describe('TarifsEventailComponent', () => {
  let fixture: ComponentFixture<TarifsEventailComponent>;
  let racine: HTMLElement;

  beforeEach(() => {
    // Images d'animation jouées sur une horloge du test : le résultat ne dépend pas de la machine.
    let horloge = 0;
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((rappel) =>
      window.setTimeout(() => rappel((horloge += 16)), 0),
    );
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation((id) => window.clearTimeout(id));
    deconnecter.mockClear();
    vi.stubGlobal('IntersectionObserver', ObservateurFactice);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    fixture = TestBed.createComponent(TarifsEventailComponent);
    const toutes = { titre: 'Tarifs', formules: FORMULES, ...entrees };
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

  const lus = (): string[] =>
    [...racine.querySelectorAll('article p:first-of-type > span:first-child')].map((e) =>
      (e.textContent ?? '').replace(/\s+/g, ' ').trim(),
    );

  it('change les prix avec la période, et garde le prix mensuel sans prix annuel', async () => {
    await monter();
    expect(lus()).toEqual(['19 €', '1 200 €']);
    racine.querySelectorAll<HTMLInputElement>('input[type="radio"]')[1]?.click();
    await fixture.whenStable();
    expect(fixture.componentInstance.annuel()).toBe(true);
    expect(lus()).toEqual(['9 €', '1 200 €']);
  });

  it('place les cartes de part et d’autre du centre', async () => {
    await monter();
    const places = [...racine.querySelectorAll<HTMLElement>('li[style*="--c"]')];
    expect(places.map((p) => p.style.getPropertyValue('--c'))).toEqual(['-0.5', '0.5']);
  });

  it('attend dans le paquet, puis se distribue à l’entrée dans l’écran', async () => {
    await monter();
    expect(racine.querySelectorAll('[data-paquet]').length).toBe(2);
    await new Promise((resoudre) => requestAnimationFrame(resoudre));
    entrer();
    await fixture.whenStable();
    expect(racine.querySelectorAll('[data-paquet]').length).toBe(0);
  });

  it('montre les cartes tout de suite quand les animations sont coupées', async () => {
    await monter({ animations: false });
    expect(racine.querySelectorAll('[data-paquet]').length).toBe(0);
  });

  it('lie chaque action à sa route', async () => {
    await monter();
    expect([...racine.querySelectorAll('a')].map((a) => a.getAttribute('href'))).toEqual([
      '/un',
      '/deux',
    ]);
  });
});
