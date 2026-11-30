import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { NavbarMegaMenuComponent, LienNav } from '../navbar-mega-menu.component';

const LIENS: readonly LienNav[] = [
  { libelle: 'Produits' },
  { libelle: 'Tarifs', href: '/tarifs' },
  { libelle: 'Contact', route: '/contact' },
];

describe('NavbarMegaMenuComponent', () => {
  let fixture: ComponentFixture<NavbarMegaMenuComponent>;
  let racine: HTMLElement;

  const q = (sel: string): HTMLElement | null => racine.querySelector<HTMLElement>(sel);
  const tous = (sel: string): HTMLElement[] => [...racine.querySelectorAll<HTMLElement>(sel)];
  const burger = (): HTMLElement => q('header > div > button[aria-controls]') as HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    fixture = TestBed.createComponent(NavbarMegaMenuComponent);
    fixture.componentRef.setInput('liens', LIENS);
    for (const [nom, valeur] of Object.entries(entrees)) fixture.componentRef.setInput(nom, valeur);
    racine = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  }

  it('rend la marque et nomme la navigation', async () => {
    await monter({ marque: 'Atelier' });
    expect(racine.textContent).toContain('Atelier');
    expect(q('nav')?.getAttribute('aria-label')).toBe('Navigation principale');
  });

  it('rend un lien par entrée pour la barre et pour le menu mobile', async () => {
    await monter();
    expect(tous('header > div > nav > ul > li > a')).toHaveLength(3);
    expect(tous('header > nav > div > ul > li > a')).toHaveLength(3);
  });

  it('donne un href aux liens ordinaires et résout les routes', async () => {
    await monter();
    const liens = tous('header > div > nav > ul > li > a');
    expect(liens[0].getAttribute('href')).toBe('#');
    expect(liens[1].getAttribute('href')).toBe('/tarifs');
    expect(liens[2].getAttribute('href')).toBe('/contact');
  });

  it('marque le lien actif et borne un index hors limites', async () => {
    await monter({ actif: 1 });
    expect(tous('header > div > nav > ul > li > a')[1].getAttribute('aria-current')).toBe('page');
    fixture.componentRef.setInput('actif', 9);
    await fixture.whenStable();
    expect(tous('header > div > nav > ul > li > a')[2].getAttribute('data-actif')).toBe('true');
  });

  it('change de lien actif au clic et referme le menu', async () => {
    await monter({ ouvert: true });
    tous('header > div > nav > ul > li > a')[1].click();
    await fixture.whenStable();
    expect(fixture.componentInstance.actif()).toBe(1);
    expect(fixture.componentInstance.ouvert()).toBe(false);
  });

  it('n’affiche le bouton d’action que s’il a un libellé, et émet au clic', async () => {
    await monter();
    expect(q('header > div > button:not([aria-controls])')).toBeNull();
    fixture.componentRef.setInput('action', 'Commencer');
    await fixture.whenStable();
    let appels = 0;
    fixture.componentInstance.agir.subscribe(() => appels++);
    q('header > div > button:not([aria-controls])')?.click();
    expect(appels).toBe(1);
  });

  it('ouvre et ferme le menu avec le bouton, en annonçant son état', async () => {
    await monter();
    expect(burger().getAttribute('aria-expanded')).toBe('false');
    expect(burger().getAttribute('aria-label')).toBe('Ouvrir le menu');
    burger().click();
    await fixture.whenStable();
    expect(fixture.componentInstance.ouvert()).toBe(true);
    expect(burger().getAttribute('aria-expanded')).toBe('true');
    expect(burger().getAttribute('aria-label')).toBe('Fermer le menu');
    burger().click();
    await fixture.whenStable();
    expect(fixture.componentInstance.ouvert()).toBe(false);
  });

  it('rend le menu inerte tant qu’il est fermé', async () => {
    await monter();
    const menu = q('#' + burger().getAttribute('aria-controls')) as HTMLElement;
    expect(menu.hasAttribute('inert')).toBe(true);
    burger().click();
    await fixture.whenStable();
    expect(menu.hasAttribute('inert')).toBe(false);
  });

  it('referme avec Échap', async () => {
    await monter({ ouvert: true });
    q('header')?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await fixture.whenStable();
    expect(fixture.componentInstance.ouvert()).toBe(false);
  });

  const AVEC_ENFANTS: readonly LienNav[] = [
    {
      libelle: 'Produits',
      enfants: [
        { libelle: 'Analyses', description: 'Suivez vos chiffres.', route: '/analyses' },
        { libelle: 'Automatisations', href: '/automatisations' },
      ],
    },
    { libelle: 'Tarifs', href: '/tarifs' },
  ];

  async function monterMega(): Promise<void> {
    await monter({ liens: AVEC_ENFANTS });
  }

  const declencheur = (): HTMLElement => q('header > div > nav > ul > li > button') as HTMLElement;
  const mega = (): HTMLElement => q('header > div > nav > ul > li > div') as HTMLElement;

  it('rend un bouton, pas un lien, pour un lien à sous-liens', async () => {
    await monterMega();
    expect(declencheur().textContent).toContain('Produits');
    expect(declencheur().getAttribute('aria-expanded')).toBe('false');
    expect(tous('header > div > nav > ul > li > a')).toHaveLength(1);
  });

  it('ouvre et ferme le panneau au clic, en annonçant son état', async () => {
    await monterMega();
    expect(mega().hasAttribute('inert')).toBe(true);
    declencheur().click();
    await fixture.whenStable();
    expect(declencheur().getAttribute('aria-expanded')).toBe('true');
    expect(mega().dataset['mega']).toBe('true');
    expect(mega().hasAttribute('inert')).toBe(false);
    expect(mega().querySelectorAll('a')).toHaveLength(2);
    expect(mega().textContent).toContain('Suivez vos chiffres.');
    declencheur().click();
    await fixture.whenStable();
    expect(declencheur().getAttribute('aria-expanded')).toBe('false');
  });

  it('relie le bouton à son panneau', async () => {
    await monterMega();
    expect(declencheur().getAttribute('aria-controls')).toBe(mega().id);
  });

  it('referme avec Échap et au clic hors de la barre', async () => {
    await monterMega();
    declencheur().click();
    await fixture.whenStable();
    q('header')?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await fixture.whenStable();
    expect(declencheur().getAttribute('aria-expanded')).toBe('false');
    declencheur().click();
    await fixture.whenStable();
    document.body.click();
    await fixture.whenStable();
    expect(declencheur().getAttribute('aria-expanded')).toBe('false');
  });

  it('active le lien parent et referme quand on choisit un sous-lien', async () => {
    await monterMega();
    fixture.componentRef.setInput('actif', 1);
    declencheur().click();
    await fixture.whenStable();
    mega().querySelectorAll('a')[1].click();
    await fixture.whenStable();
    expect(fixture.componentInstance.actif()).toBe(0);
    expect(declencheur().getAttribute('aria-expanded')).toBe('false');
  });

  it('devient un accordéon dans le menu mobile', async () => {
    await monterMega();
    const bouton = q('header > nav button[aria-expanded]') as HTMLElement;
    const accordeon = bouton.nextElementSibling as HTMLElement;
    expect(accordeon.hasAttribute('inert')).toBe(true);
    bouton.click();
    await fixture.whenStable();
    expect(bouton.getAttribute('aria-expanded')).toBe('true');
    expect(accordeon.dataset['acc']).toBe('true');
    expect(accordeon.hasAttribute('inert')).toBe(false);
    expect(accordeon.querySelectorAll('a')).toHaveLength(2);
  });
});
