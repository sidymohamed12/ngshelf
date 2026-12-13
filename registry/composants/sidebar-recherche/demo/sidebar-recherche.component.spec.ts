import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ElementRecherche, SidebarRechercheComponent } from '../sidebar-recherche.component';

const ELEMENTS: readonly ElementRecherche[] = [
  { libelle: 'Accueil', icone: 'M4 11l8-7 8 7' },
  { libelle: 'Messages', icone: 'M5 5h14', href: '/messages', badge: 3 },
  { libelle: 'Réglages', icone: 'M12 3v3', route: '/reglages', motsCles: ['préférences'] },
];

describe('SidebarRechercheComponent', () => {
  let fixture: ComponentFixture<SidebarRechercheComponent>;
  let racine: HTMLElement;

  const q = (sel: string): HTMLElement | null => racine.querySelector<HTMLElement>(sel);
  const tous = (sel: string): HTMLElement[] => [...racine.querySelectorAll<HTMLElement>(sel)];
  const champ = (): HTMLInputElement => q('input') as HTMLInputElement;
  const liens = (): HTMLElement[] => tous('nav a');
  const declencheur = (): HTMLElement => q('button[aria-controls]') as HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    fixture = TestBed.createComponent(SidebarRechercheComponent);
    fixture.componentRef.setInput('elements', ELEMENTS);
    for (const [nom, valeur] of Object.entries(entrees)) fixture.componentRef.setInput(nom, valeur);
    racine = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  }

  async function saisir(texte: string): Promise<void> {
    champ().value = texte;
    champ().dispatchEvent(new Event('input', { bubbles: true }));
    await fixture.whenStable();
  }

  it('liste tous les éléments quand la recherche est vide', async () => {
    await monter();
    expect(q('nav')?.getAttribute('aria-label')).toBe('Navigation principale');
    expect(liens()).toHaveLength(3);
    expect(q('[role="status"]')?.textContent?.trim()).toBe('');
    expect(champ().getAttribute('aria-label')).toBe('Rechercher');
  });

  it('filtre en direct, sans tenir compte des accents ni de la casse', async () => {
    await monter();
    await saisir('REGL');
    expect(liens()).toHaveLength(1);
    expect(liens()[0].textContent).toContain('Réglages');
    expect(fixture.componentInstance.requete()).toBe('REGL');
  });

  it('surligne le passage trouvé', async () => {
    await monter();
    await saisir('ess');
    expect(q('nav mark')?.textContent).toBe('ess');
    expect(liens()[0].textContent?.replace(/\s+/g, '')).toContain('Messages');
  });

  it('trouve aussi par mots-clés, sans surlignage', async () => {
    await monter();
    await saisir('preferences');
    expect(liens()).toHaveLength(1);
    expect(liens()[0].textContent).toContain('Réglages');
    expect(q('nav mark')).toBeNull();
  });

  it('annonce le nombre de résultats', async () => {
    await monter();
    await saisir('e');
    expect(q('[role="status"]')?.textContent?.trim()).toBe('3 résultats');
    await saisir('mess');
    expect(q('[role="status"]')?.textContent?.trim()).toBe('1 résultat');
  });

  it('affiche l’état sans résultat avec un bouton qui efface la recherche', async () => {
    await monter();
    await saisir('zzz');
    expect(liens()).toHaveLength(0);
    expect(q('[role="status"]')?.textContent?.trim()).toBe('Aucun résultat');
    const vide = tous('aside > button').at(-1) as HTMLElement;
    vide.click();
    await fixture.whenStable();
    expect(fixture.componentInstance.requete()).toBe('');
    expect(liens()).toHaveLength(3);
    expect(racine.ownerDocument.activeElement).toBe(champ());
  });

  it('efface la recherche avec la croix du champ', async () => {
    await monter({ requete: 'mess' });
    q('button[aria-label="Effacer la recherche"]')?.click();
    await fixture.whenStable();
    expect(fixture.componentInstance.requete()).toBe('');
    expect(q('kbd')?.textContent).toBe('/');
  });

  it('efface la recherche avec Échap hors du plein écran', async () => {
    await monter({ requete: 'mess' });
    champ().dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await fixture.whenStable();
    expect(fixture.componentInstance.requete()).toBe('');
  });

  it('ouvre le premier résultat avec Entrée et passe de liste en liste avec les flèches', async () => {
    await monter();
    champ().dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    expect(racine.ownerDocument.activeElement).toBe(liens()[0]);
    liens()[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    expect(racine.ownerDocument.activeElement).toBe(liens()[1]);
    liens()[1].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }));
    liens()[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }));
    expect(racine.ownerDocument.activeElement).toBe(champ());
    await saisir('accueil');
    champ().dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    await fixture.whenStable();
    expect(fixture.componentInstance.actif()).toBe(0);
  });

  it('marque l’élément actif avec son index d’origine, même filtré', async () => {
    await monter({ actif: 1 });
    await saisir('mess');
    expect(liens()[0].getAttribute('aria-current')).toBe('page');
  });

  it('place le focus dans le champ avec la touche « / », sauf pendant une saisie', async () => {
    await monter();
    const document = racine.ownerDocument;
    const autre = document.createElement('input');
    document.body.append(autre);
    autre.dispatchEvent(new KeyboardEvent('keydown', { key: '/', bubbles: true }));
    await fixture.whenStable();
    expect(fixture.componentInstance.ouvert()).toBe(false);
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: '/', bubbles: true }));
    await fixture.whenStable();
    expect(fixture.componentInstance.ouvert()).toBe(true);
    expect(document.activeElement).toBe(champ());
    autre.remove();
  });

  it('ouvre et ferme la recherche plein écran avec la barre, en annonçant son état', async () => {
    await monter();
    expect(declencheur().getAttribute('aria-expanded')).toBe('false');
    expect(declencheur().getAttribute('aria-controls')).toBe(q('aside')?.id);
    declencheur().click();
    await fixture.whenStable();
    expect(q('[data-ouvert]')?.dataset['ouvert']).toBe('true');
    expect(racine.ownerDocument.activeElement).toBe(champ());
    q('button[aria-label="Fermer la recherche"]')?.click();
    await fixture.whenStable();
    expect(fixture.componentInstance.ouvert()).toBe(false);
  });

  it('referme avec Échap en gardant la saisie, et ferme au choix d’un lien', async () => {
    await monter({ ouvert: true, requete: 'accu', actif: 2 });
    champ().dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await fixture.whenStable();
    expect(fixture.componentInstance.ouvert()).toBe(false);
    expect(fixture.componentInstance.requete()).toBe('accu');
    fixture.componentRef.setInput('ouvert', true);
    await fixture.whenStable();
    liens()[0].click();
    await fixture.whenStable();
    expect(fixture.componentInstance.actif()).toBe(0);
    expect(fixture.componentInstance.ouvert()).toBe(false);
  });

  it('garde le focus dans le plein écran ouvert avec Tab', async () => {
    await monter({ ouvert: true });
    const cibles = tous('aside a, aside button, aside input');
    const derniere = cibles[cibles.length - 1];
    derniere.focus();
    const evenement = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true });
    derniere.dispatchEvent(evenement);
    expect(evenement.defaultPrevented).toBe(true);
  });

  describe('burger (mobile)', () => {
    const burger = (): HTMLElement => tous('button[aria-controls]')[1];

    it('propose un burger distinct de la barre de recherche, relié au panneau', async () => {
      await monter();
      expect(tous('button[aria-controls]')).toHaveLength(2);
      expect(burger().getAttribute('aria-label')).toBe('Ouvrir le menu');
      expect(burger().getAttribute('aria-expanded')).toBe('false');
      expect(burger().getAttribute('aria-controls')).toBe(q('aside')?.id);
    });

    it('ouvre les liens seuls, sans reprendre le texte déjà cherché', async () => {
      await monter({ requete: 'mess' });
      burger().click();
      await fixture.whenStable();
      expect(q('[data-mode]')?.dataset['mode']).toBe('menu');
      expect(q('[data-ouvert]')?.dataset['ouvert']).toBe('true');
      expect(burger().getAttribute('aria-expanded')).toBe('true');
      expect(fixture.componentInstance.requete()).toBe('');
      expect(liens()).toHaveLength(3);
      expect(q('aside button[aria-label]:not([tabindex])')?.getAttribute('aria-label')).toBe(
        'Fermer le menu',
      );
    });

    it('la barre de recherche ouvre le mode recherche et nomme son bouton de fermeture', async () => {
      await monter();
      declencheur().click();
      await fixture.whenStable();
      expect(q('[data-mode]')?.dataset['mode']).toBe('recherche');
      expect(q('aside button[aria-label]:not([tabindex])')?.getAttribute('aria-label')).toBe(
        'Fermer la recherche',
      );
    });

    it('rend le focus au burger quand le menu se referme', async () => {
      await monter();
      burger().click();
      await fixture.whenStable();
      q('[data-ouvert]')?.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
      );
      await fixture.whenStable();
      expect(fixture.componentInstance.ouvert()).toBe(false);
      expect(racine.ownerDocument.activeElement).toBe(burger());
    });
  });
});
