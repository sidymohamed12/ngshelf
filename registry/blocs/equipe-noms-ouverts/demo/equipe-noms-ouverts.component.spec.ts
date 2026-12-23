import { ComponentFixture, TestBed } from '@angular/core/testing';
import { EquipeNomsOuvertsComponent, MembreEquipe } from '../equipe-noms-ouverts.component';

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

const MEMBRES: readonly MembreEquipe[] = [
  { prenom: 'Awa', nom: 'Sy', role: 'Fondatrice', photo: 'a.svg' },
  { prenom: 'Ibrahima', nom: 'Ndiaye', role: 'Meunier', photo: 'b.svg' },
];

describe('EquipeNomsOuvertsComponent', () => {
  let fixture: ComponentFixture<EquipeNomsOuvertsComponent>;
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
    fixture = TestBed.createComponent(EquipeNomsOuvertsComponent);
    const toutes = { titre: 'Équipe', membres: MEMBRES, ...entrees };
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

  const boutons = (): HTMLButtonElement[] => [...racine.querySelectorAll('button')];
  const presses = (): (string | null)[] => boutons().map((b) => b.getAttribute('aria-pressed'));

  it('donne à chaque bouton le nom entier, malgré les lettres séparées', async () => {
    await monter();
    expect(boutons().map((b) => b.getAttribute('aria-label'))).toEqual([
      'Awa Sy',
      'Ibrahima Ndiaye',
    ]);
  });

  it('ouvre au survol, au focus et au clic', async () => {
    await monter();
    expect(presses()).toEqual(['true', 'false']);
    boutons()[1]?.dispatchEvent(new MouseEvent('pointerenter'));
    await fixture.whenStable();
    expect(presses()).toEqual(['false', 'true']);
    boutons()[0]?.dispatchEvent(new FocusEvent('focus'));
    await fixture.whenStable();
    expect(presses()).toEqual(['true', 'false']);
    boutons()[1]?.click();
    expect(fixture.componentInstance.actif()).toBe(1);
  });

  it('ignore le survol simulé par le doigt : l’appui ouvre', async () => {
    await monter();
    const evenement = Object.assign(new MouseEvent('pointerenter'), { pointerType: 'touch' });
    boutons()[1]?.dispatchEvent(evenement);
    expect(fixture.componentInstance.actif()).toBe(0);
  });

  it('ajoute la colonne de présentation seulement si un membre en a une, et n’en montre qu’une', async () => {
    await monter();
    expect(racine.querySelector('[data-detaille]')).toBeNull();
    const membres = MEMBRES.map((membre) => ({
      ...membre,
      presentation: `À propos de ${membre.prenom}`,
      lien: { libelle: 'Écrire', url: 'mailto:a@exemple.sn' },
    }));
    fixture.componentRef.setInput('membres', membres);
    fixture.componentRef.setInput('actif', 1);
    await fixture.whenStable();
    const section = racine.querySelector('section');
    expect(section?.hasAttribute('data-detaille')).toBe(true);
    expect(section?.style.getPropertyValue('--part')).toBe('1');
    const libres = [...racine.querySelectorAll('ul + div > div > div')].filter(
      (d) => !d.hasAttribute('inert'),
    );
    expect(libres.map((d) => d.querySelector('p')?.textContent?.trim())).toEqual([
      'À propos de Ibrahima',
    ]);
  });

  it('calcule la taille sur le nom le plus long', async () => {
    await monter();
    expect(racine.querySelector('section')?.style.getPropertyValue('--car')).toBe('15');
  });

  it('fait monter les lignes à l’entrée dans l’écran', async () => {
    await monter();
    expect(racine.querySelector('[data-attend]')).not.toBeNull();
    await new Promise((resoudre) => requestAnimationFrame(resoudre));
    entrer();
    await fixture.whenStable();
    expect(racine.querySelector('[data-attend]')).toBeNull();
  });

  it('ne cache rien quand les animations sont coupées', async () => {
    await monter({ animations: false });
    expect(racine.querySelector('[data-attend]')).toBeNull();
  });
});
