import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { NavMobileEncocheComponent, OngletNav } from '../nav-mobile-encoche.component';

const ONGLETS: readonly OngletNav[] = [
  { libelle: 'Accueil', icone: 'accueil' },
  { libelle: 'Recherche', icone: 'recherche' },
  { libelle: 'Messages', icone: 'messages', badge: 3 },
  { libelle: 'Profil', icone: 'profil' },
];

describe('NavMobileEncocheComponent', () => {
  let fixture: ComponentFixture<NavMobileEncocheComponent>;
  let racine: HTMLElement;

  const onglets = (): HTMLElement[] => [
    ...racine.querySelectorAll<HTMLElement>('nav > ul > li > [data-actif]'),
  ];
  const nav = (): HTMLElement => racine.querySelector('nav') as HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    fixture = TestBed.createComponent(NavMobileEncocheComponent);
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
});
