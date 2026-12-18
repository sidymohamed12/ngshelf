import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NavMobileRepliableComponent, ElementMenu } from '../nav-mobile-repliable.component';

const ELEMENTS: readonly ElementMenu[] = [
  { libelle: 'Accueil', icone: 'accueil' },
  { libelle: 'Boîte de réception', icone: 'boite', badge: 1 },
  { libelle: 'Mes tickets', icone: 'cible' },
  { libelle: 'Projets', icone: 'cube' },
  { libelle: 'Vues', icone: 'couches' },
  { libelle: 'Réglages', icone: 'reglages' },
];
const LARGEUR_BOUTON = 44;

describe('NavMobileRepliableComponent', () => {
  let fixture: ComponentFixture<NavMobileRepliableComponent>;
  let racine: HTMLElement;

  const nav = (): HTMLElement => racine.querySelector('nav') as HTMLElement;
  const barre = (): HTMLElement =>
    racine.querySelector('nav > div > div > ul:first-child') as HTMLElement;
  const liste = (): HTMLElement =>
    racine.querySelector('nav > div > div > ul:last-child') as HTMLElement;
  const boutonsBarre = (): HTMLElement[] => [...barre().querySelectorAll<HTMLElement>('button')];
  const lignes = (): HTMLElement[] => [...liste().querySelectorAll<HTMLElement>('button')];
  const recherche = (): HTMLElement => racine.querySelector('nav > div > button') as HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(NavMobileRepliableComponent);
    fixture.componentRef.setInput('elements', ELEMENTS);
    for (const [nom, valeur] of Object.entries(entrees)) fixture.componentRef.setInput(nom, valeur);
    racine = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  }

  function pointeur(cible: HTMLElement, type: string, x: number): void {
    cible.dispatchEvent(new MouseEvent(type, { clientX: x, button: 0, bubbles: true }));
  }

  it('nomme le menu et rend une ligne par élément dans la liste', async () => {
    await monter();
    expect(nav().getAttribute('aria-label')).toBe('Navigation principale');
    expect(lignes()).toHaveLength(6);
    expect(lignes()[1].textContent).toContain('Boîte de réception');
    expect(lignes()[1].textContent).toContain('1');
  });

  it('est replié au départ : barre active, liste inerte', async () => {
    await monter();
    expect(nav().dataset['ouvert']).toBe('false');
    expect(barre().hasAttribute('inert')).toBe(false);
    expect(liste().hasAttribute('inert')).toBe(true);
  });

  it('est déployé quand `ouvert` vaut true : barre inerte, liste active', async () => {
    await monter({ ouvert: true });
    expect(nav().dataset['ouvert']).toBe('true');
    expect(barre().hasAttribute('inert')).toBe(true);
    expect(liste().hasAttribute('inert')).toBe(false);
  });

  it('garde les premiers éléments dans la barre repliée, plus le bouton de dépliage', async () => {
    await monter({ ouvert: false });
    expect(boutonsBarre()).toHaveLength(4);
    expect(boutonsBarre()[1].getAttribute('aria-label')).toBe('Boîte de réception : 1');
    expect(boutonsBarre()[3].getAttribute('aria-label')).toBe('Déplier le menu');
    expect(barre().hasAttribute('inert')).toBe(false);
    expect(liste().hasAttribute('inert')).toBe(true);
  });

  it('respecte `visibles`', async () => {
    await monter({ ouvert: false, visibles: 2 });
    expect(boutonsBarre()).toHaveLength(3);
  });

  it('marque l’élément actif comme page courante et règle --i', async () => {
    await monter({ actif: 1, ouvert: false });
    expect(boutonsBarre()[1].getAttribute('aria-current')).toBe('page');
    expect(lignes()[1].getAttribute('aria-current')).toBe('page');
    expect(nav().style.getPropertyValue('--i')).toBe('1');
  });

  it('retire la pastille quand l’actif n’est pas dans la barre', async () => {
    await monter({ actif: 4, ouvert: false });
    expect(nav().dataset['horsBarre']).toBe('true');
  });

  it('choisit un élément dans la liste et se replie', async () => {
    await monter({ ouvert: true });
    lignes()[2].click();
    await fixture.whenStable();
    expect(fixture.componentInstance.actif()).toBe(2);
    expect(fixture.componentInstance.ouvert()).toBe(false);
  });

  it('se déplie avec le bouton de la barre et se replie avec Échap', async () => {
    await monter({ ouvert: false });
    boutonsBarre()[3].click();
    await fixture.whenStable();
    expect(fixture.componentInstance.ouvert()).toBe(true);
    nav().dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await fixture.whenStable();
    expect(fixture.componentInstance.ouvert()).toBe(false);
  });

  it('change d’élément au clic sur une icône de la barre', async () => {
    await monter({ ouvert: false });
    boutonsBarre()[2].click();
    await fixture.whenStable();
    expect(fixture.componentInstance.actif()).toBe(2);
  });

  it('émet `rechercher` au clic sur le bouton de recherche', async () => {
    await monter();
    let appels = 0;
    fixture.componentInstance.rechercher.subscribe(() => appels++);
    recherche().click();
    expect(appels).toBe(1);
    expect(recherche().getAttribute('aria-label')).toBe('Rechercher');
  });

  describe('glissement sur la barre', () => {
    beforeEach(() => {
      vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (
        this: HTMLElement,
      ) {
        const position = [...(barre()?.querySelectorAll('[data-position]') ?? [])].indexOf(this);
        const gauche = position < 0 ? 0 : position * LARGEUR_BOUTON;
        const largeur = position < 0 ? 4 * LARGEUR_BOUTON : LARGEUR_BOUTON;
        return {
          left: gauche,
          width: largeur,
          right: gauche + largeur,
          top: 0,
          bottom: 40,
          height: 40,
          x: gauche,
          y: 0,
          toJSON: () => ({}),
        };
      });
    });
    afterEach(() => vi.restoreAllMocks());

    it('montre la bulle à l’appui et la retire au relâché', async () => {
      await monter({ ouvert: false });
      pointeur(barre(), 'pointerdown', 30);
      await fixture.whenStable();
      expect(nav().dataset['glisse']).toBe('true');
      expect(nav().style.getPropertyValue('--bx')).toBe('30');
      pointeur(barre(), 'pointerup', 30);
      await fixture.whenStable();
      expect(nav().dataset['glisse']).toBe('false');
    });

    it('choisit l’icône sous le doigt au relâché', async () => {
      await monter({ ouvert: false });
      pointeur(barre(), 'pointerdown', 20);
      pointeur(barre(), 'pointermove', 100);
      pointeur(barre(), 'pointerup', 100);
      await fixture.whenStable();
      expect(fixture.componentInstance.actif()).toBe(2);
    });

    it('déplie le menu quand on relâche sur le bouton de dépliage', async () => {
      await monter({ ouvert: false });
      pointeur(barre(), 'pointerdown', 20);
      pointeur(barre(), 'pointermove', 160);
      pointeur(barre(), 'pointerup', 160);
      await fixture.whenStable();
      expect(fixture.componentInstance.ouvert()).toBe(true);
    });

    it('annule le glissement quand le doigt quitte la barre', async () => {
      await monter({ ouvert: false });
      pointeur(barre(), 'pointerdown', 20);
      barre().dispatchEvent(new MouseEvent('pointerleave'));
      await fixture.whenStable();
      expect(nav().dataset['glisse']).toBe('false');
      expect(fixture.componentInstance.actif()).toBe(0);
    });
  });

  it('pose la barre en bas de l’écran avec `fixe`', async () => {
    await monter({ fixe: true });
    expect(nav().dataset['fixe']).toBe('true');
  });
});
