import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { GroupeSection, SidebarSectionsComponent } from '../sidebar-sections.component';

const GROUPES: readonly GroupeSection[] = [
  {
    id: 'principal',
    libelle: 'Principal',
    elements: [
      { id: 'accueil', libelle: 'Accueil', icone: 'M4 11l8-7 8 7' },
      { id: 'messages', libelle: 'Messages', icone: 'M5 5h14', href: '/messages', badge: 3 },
    ],
  },
  {
    id: 'compte',
    libelle: 'Compte',
    elements: [
      { id: 'reglages', libelle: 'Réglages', icone: 'M12 3v3', route: '/reglages', badge: 0 },
    ],
  },
];

describe('SidebarSectionsComponent', () => {
  let fixture: ComponentFixture<SidebarSectionsComponent>;
  let racine: HTMLElement;

  const q = (sel: string): HTMLElement | null => racine.querySelector<HTMLElement>(sel);
  const tous = (sel: string): HTMLElement[] => [...racine.querySelectorAll<HTMLElement>(sel)];
  const sections = (): HTMLElement[] => tous('section');
  const liens = (): HTMLElement[] => tous('section a');

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    fixture = TestBed.createComponent(SidebarSectionsComponent);
    fixture.componentRef.setInput('groupes', GROUPES);
    for (const [nom, valeur] of Object.entries(entrees)) fixture.componentRef.setInput(nom, valeur);
    racine = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  }

  it('rend la navigation nommée, un titre par groupe et un lien par élément', async () => {
    await monter();
    expect(q('nav')?.getAttribute('aria-label')).toBe('Navigation principale');
    expect(tous('h2').map((h) => h.textContent?.trim())).toEqual(['Principal', 'Compte']);
    expect(liens()).toHaveLength(3);
  });

  it('nomme chaque section par son titre', async () => {
    await monter();
    for (const section of sections()) {
      const titre = q(`#${section.getAttribute('aria-labelledby')}`);
      expect(titre?.tagName).toBe('H2');
    }
  });

  it('donne un href aux liens ordinaires et résout les routes', async () => {
    await monter();
    expect(liens()[0].getAttribute('href')).toBe('#');
    expect(liens()[1].getAttribute('href')).toBe('/messages');
    expect(liens()[2].getAttribute('href')).toBe('/reglages');
  });

  it('affiche la pastille seulement quand le comptage est positif', async () => {
    await monter();
    expect(liens()[1].textContent).toContain('3');
    expect(liens()[2].textContent?.trim()).toBe('Réglages');
  });

  it('marque l’élément actif par son identifiant et change d’élément au clic', async () => {
    await monter({ actif: 'messages' });
    expect(liens()[1].getAttribute('aria-current')).toBe('page');
    liens()[0].click();
    await fixture.whenStable();
    expect(fixture.componentInstance.actif()).toBe('accueil');
    expect(liens()[0].getAttribute('aria-current')).toBe('page');
  });

  it('ouvre et ferme le tiroir avec le burger, en annonçant son état', async () => {
    await monter();
    const burger = q('button[aria-controls]') as HTMLElement;
    expect(burger.getAttribute('aria-expanded')).toBe('false');
    expect(burger.getAttribute('aria-label')).toBe('Ouvrir le menu');
    expect(burger.getAttribute('aria-controls')).toBe(q('aside')?.id);
    burger.click();
    await fixture.whenStable();
    expect(q('[data-ouvert]')?.dataset['ouvert']).toBe('true');
    expect(burger.getAttribute('aria-expanded')).toBe('true');
    expect(burger.getAttribute('aria-label')).toBe('Fermer le menu');
    burger.click();
    await fixture.whenStable();
    expect(fixture.componentInstance.ouvert()).toBe(false);
  });

  it('referme avec Échap en rendant le focus au burger, et avec le voile', async () => {
    await monter({ ouvert: true });
    q('[data-ouvert]')?.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
    );
    await fixture.whenStable();
    expect(fixture.componentInstance.ouvert()).toBe(false);
    expect(racine.ownerDocument.activeElement).toBe(q('button[aria-controls]'));
    fixture.componentRef.setInput('ouvert', true);
    await fixture.whenStable();
    q('button[aria-hidden="true"]')?.click();
    await fixture.whenStable();
    expect(fixture.componentInstance.ouvert()).toBe(false);
  });

  it('referme le tiroir quand on choisit un élément', async () => {
    await monter({ ouvert: true });
    liens()[0].click();
    await fixture.whenStable();
    expect(fixture.componentInstance.actif()).toBe('accueil');
    expect(fixture.componentInstance.ouvert()).toBe(false);
  });

  it('ramène le focus au bout du tiroir avec Tab, et en sens inverse avec Maj+Tab', async () => {
    await monter({ ouvert: true });
    const cibles = tous('aside a, aside button').filter(
      (e) => e.checkVisibility?.({ visibilityProperty: true }) ?? true,
    );
    const premiere = cibles[0];
    const derniere = cibles.at(-1) as HTMLElement;
    derniere.focus();
    const avant = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true });
    derniere.dispatchEvent(avant);
    expect(avant.defaultPrevented).toBe(true);
    expect(racine.ownerDocument.activeElement).toBe(premiere);
    const arriere = new KeyboardEvent('keydown', {
      key: 'Tab',
      shiftKey: true,
      bubbles: true,
      cancelable: true,
    });
    premiere.dispatchEvent(arriere);
    expect(arriere.defaultPrevented).toBe(true);
    expect(racine.ownerDocument.activeElement).toBe(derniere);
  });

  it('affiche le lien d’aide du pied, avec texte et adresse réglables', async () => {
    await monter();
    const aide = tous('a').at(-1) as HTMLElement;
    expect(aide.textContent).toContain('Aide et support');
    expect(aide.getAttribute('href')).toBe('#');
    fixture.componentRef.setInput('libelleAide', 'Besoin d’aide ?');
    fixture.componentRef.setInput('hrefAide', '/aide');
    await fixture.whenStable();
    expect(aide.textContent).toContain('Besoin d’aide ?');
    expect(aide.getAttribute('href')).toBe('/aide');
  });
});
