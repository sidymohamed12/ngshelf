import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { NavMobileActionComponent, OngletNav, ActionNav } from '../nav-mobile-action.component';

const ONGLETS: readonly OngletNav[] = [
  { libelle: 'Accueil', icone: 'accueil' },
  { libelle: 'Recherche', icone: 'recherche' },
  { libelle: 'Messages', icone: 'messages', badge: 3 },
  { libelle: 'Profil', icone: 'profil' },
];

describe('NavMobileActionComponent', () => {
  let fixture: ComponentFixture<NavMobileActionComponent>;
  let racine: HTMLElement;

  const onglets = (): HTMLElement[] => [
    ...racine.querySelectorAll<HTMLElement>('nav > ul > li > [data-actif]'),
  ];
  const nav = (): HTMLElement => racine.querySelector('nav') as HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    fixture = TestBed.createComponent(NavMobileActionComponent);
    fixture.componentRef.setInput('onglets', ONGLETS);
    for (const [nom, valeur] of Object.entries(entrees)) fixture.componentRef.setInput(nom, valeur);
    racine = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  }

  it('nomme la navigation et rend un onglet par entrée, avec son libellé', async () => {
    await monter();
    expect(nav().getAttribute('aria-label')).toBe('Navigation principale');
    expect(onglets()).toHaveLength(4);
    expect(onglets()[0].textContent).toContain('Accueil');
  });

  it('marque l’onglet actif comme page courante', async () => {
    await monter({ actif: 1 });
    expect(onglets()[1].getAttribute('aria-current')).toBe('page');
    expect(onglets()[1].dataset['actif']).toBe('true');
    expect(onglets()[0].hasAttribute('aria-current')).toBe(false);
    expect(nav().style.getPropertyValue('--i')).toBe('1');
    expect(nav().style.getPropertyValue('--n')).toBe('4');
  });

  it('change d’onglet au clic et met à jour `actif`', async () => {
    await monter();
    onglets()[3].click();
    await fixture.whenStable();
    expect(fixture.componentInstance.actif()).toBe(3);
    expect(onglets()[3].getAttribute('aria-current')).toBe('page');
  });

  it('borne un index actif hors limites', async () => {
    await monter({ actif: 12 });
    expect(nav().style.getPropertyValue('--i')).toBe('3');
  });

  it('affiche la pastille et l’annonce dans le nom de l’onglet', async () => {
    await monter();
    const messages = onglets()[2];
    expect(messages.getAttribute('aria-label')).toBe('Messages : 3');
    expect(messages.querySelector('[aria-hidden="true"]:not(svg)')?.textContent?.trim()).toBe('3');
    expect(onglets()[0].getAttribute('aria-label')).toBe('Accueil');
  });

  it('plafonne la pastille à 99+', async () => {
    await monter({ onglets: [{ libelle: 'Messages', icone: 'messages', badge: 240 }] });
    expect(onglets()[0].getAttribute('aria-label')).toBe('Messages : 99+');
  });

  it('rend des liens du routeur quand les onglets ont une route', async () => {
    await monter({
      onglets: [
        { libelle: 'Accueil', icone: 'accueil', route: '/accueil' },
        { libelle: 'Profil', icone: 'profil', route: '/profil' },
      ],
    });
    const liens = racine.querySelectorAll('a');
    expect(liens).toHaveLength(2);
    expect(liens[1].getAttribute('href')).toBe('/profil');
  });

  it('se fixe en bas de l’écran sur demande', async () => {
    await monter({ fixe: true });
    expect(nav().dataset['fixe']).toBe('true');
  });

  describe('bouton-central', () => {
    const ACTIONS: readonly ActionNav[] = [
      { libelle: 'Photo', icone: 'camera' },
      { libelle: 'Note', icone: 'note' },
      { libelle: 'Vocal', icone: 'micro' },
    ];
    const creer = (): HTMLButtonElement =>
      racine.querySelector('button[aria-label="Créer"]') as HTMLButtonElement;

    it('se place au milieu des onglets', async () => {
      await monter();
      const elements = [...racine.querySelectorAll('nav > ul > li')];
      expect(elements).toHaveLength(5);
      expect(elements[2].contains(creer())).toBe(true);
    });

    it('émet `creer` quand il n’a pas d’actions', async () => {
      await monter();
      const espion = vi.fn();
      fixture.componentInstance.creer.subscribe(espion);
      expect(creer().hasAttribute('aria-expanded')).toBe(false);
      creer().click();
      expect(espion).toHaveBeenCalledTimes(1);
    });

    it('ouvre et ferme l’éventail des actions', async () => {
      await monter({ actions: ACTIONS });
      expect(creer().getAttribute('aria-expanded')).toBe('false');
      creer().click();
      await fixture.whenStable();
      expect(creer().getAttribute('aria-expanded')).toBe('true');
      expect(nav().dataset['ouvert']).toBe('true');
      nav().dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
      await fixture.whenStable();
      expect(creer().getAttribute('aria-expanded')).toBe('false');
    });

    it('place les actions en éventail et les sort de la tabulation une fois fermé', async () => {
      await monter({ actions: ACTIONS });
      const elements = [...racine.querySelectorAll<HTMLElement>('ul ul li')];
      expect(elements.map((e) => e.style.getPropertyValue('--ax'))).toEqual([
        '-0.819',
        '0',
        '0.819',
      ]);
      expect(elements[1].style.getPropertyValue('--ay')).toBe('-1');
      expect(elements[0].querySelector('button')?.getAttribute('tabindex')).toBe('-1');
    });

    it('émet l’action choisie et referme le menu', async () => {
      await monter({ actions: ACTIONS, ouvert: true });
      const espion = vi.fn();
      fixture.componentInstance.action.subscribe(espion);
      (racine.querySelector('button[aria-label="Note"]') as HTMLButtonElement).click();
      await fixture.whenStable();
      expect(espion).toHaveBeenCalledWith(1);
      expect(fixture.componentInstance.ouvert()).toBe(false);
    });
  });
});
