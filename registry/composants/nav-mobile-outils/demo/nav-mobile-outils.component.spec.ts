import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NavMobileOutilsComponent, OngletNav, OutilNav } from '../nav-mobile-outils.component';

const ONGLETS: readonly OngletNav[] = [
  { libelle: 'Accueil', icone: 'accueil' },
  { libelle: 'Boîte de réception', icone: 'boite', badge: 1 },
  { libelle: 'Notifications', icone: 'cloche' },
  { libelle: 'Vues', icone: 'couches' },
];
const OUTILS: readonly OutilNav[] = [
  { libelle: 'Couper', icone: 'ciseaux' },
  { libelle: 'Recadrer', icone: 'recadrer' },
  { libelle: 'Améliorer', icone: 'baguette' },
  { libelle: 'Texte', icone: 'texte' },
  { libelle: 'Audio', icone: 'musique' },
  { libelle: 'Vitesse', icone: 'vitesse' },
  { libelle: 'Dupliquer', icone: 'dupliquer' },
  { libelle: 'Annuler', icone: 'annuler' },
  { libelle: 'Partager', icone: 'partager' },
  { libelle: 'Enregistrer', icone: 'signet' },
  { libelle: 'Supprimer', icone: 'corbeille' },
];

describe('NavMobileOutilsComponent', () => {
  let fixture: ComponentFixture<NavMobileOutilsComponent>;
  let racine: HTMLElement;

  const nav = (): HTMLElement => racine.querySelector('nav') as HTMLElement;
  const onglets = (): HTMLElement[] => [
    ...racine.querySelectorAll<HTMLElement>('nav > div > ul > li > button'),
  ];
  const declencheur = (): HTMLElement => racine.querySelector('nav > div > button') as HTMLElement;
  const panneau = (): HTMLElement => racine.querySelector('nav > div > div') as HTMLElement;
  const outils = (): HTMLElement[] => [...panneau().querySelectorAll<HTMLElement>('button')];

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(NavMobileOutilsComponent);
    fixture.componentRef.setInput('onglets', ONGLETS);
    fixture.componentRef.setInput('outils', OUTILS);
    for (const [nom, valeur] of Object.entries(entrees)) fixture.componentRef.setInput(nom, valeur);
    racine = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  }

  it('nomme la navigation et rend un onglet par entrée', async () => {
    await monter();
    expect(nav().getAttribute('aria-label')).toBe('Navigation principale');
    expect(onglets()).toHaveLength(4);
    expect(onglets()[0].getAttribute('aria-label')).toBe('Accueil');
  });

  it('marque l’onglet actif comme page courante et règle --i et --n', async () => {
    await monter({ actif: 1 });
    expect(onglets()[1].getAttribute('aria-current')).toBe('page');
    expect(onglets()[0].hasAttribute('aria-current')).toBe(false);
    expect(nav().style.getPropertyValue('--i')).toBe('1');
    expect(nav().style.getPropertyValue('--n')).toBe('4');
  });

  it('change d’onglet au clic et met à jour `actif`', async () => {
    await monter();
    onglets()[2].click();
    await fixture.whenStable();
    expect(fixture.componentInstance.actif()).toBe(2);
  });

  it('borne un index actif hors limites', async () => {
    await monter({ actif: 12 });
    expect(nav().style.getPropertyValue('--i')).toBe('3');
  });

  it('annonce la pastille dans le nom de l’onglet', async () => {
    await monter({ onglets: [{ libelle: 'Messages', icone: 'accueil', badge: 120 }] });
    expect(onglets()[0].getAttribute('aria-label')).toBe('Messages : 99+');
  });

  it('rend un outil par entrée, avec son libellé, et règle --c', async () => {
    await monter();
    expect(outils()).toHaveLength(11);
    expect(outils()[0].textContent).toContain('Couper');
    expect(nav().style.getPropertyValue('--c')).toBe('4');
  });

  it('est fermée au départ : panneau inerte, bouton annoncé « Ouvrir les outils »', async () => {
    await monter();
    expect(nav().dataset['ouvert']).toBe('false');
    expect(panneau().hasAttribute('inert')).toBe(true);
    expect(declencheur().getAttribute('aria-expanded')).toBe('false');
    expect(declencheur().getAttribute('aria-label')).toBe('Ouvrir les outils');
  });

  it('ouvre le panneau au clic sur « + » et rend la barre inerte', async () => {
    await monter();
    declencheur().click();
    await fixture.whenStable();
    expect(nav().dataset['ouvert']).toBe('true');
    expect(panneau().hasAttribute('inert')).toBe(false);
    expect(racine.querySelector('nav ul')?.hasAttribute('inert')).toBe(true);
    expect(declencheur().getAttribute('aria-expanded')).toBe('true');
    expect(declencheur().getAttribute('aria-label')).toBe('Fermer');
  });

  it('referme avec Échap', async () => {
    await monter({ ouvert: true });
    nav().dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await fixture.whenStable();
    expect(fixture.componentInstance.ouvert()).toBe(false);
  });

  it('émet l’index de l’outil choisi et referme le panneau', async () => {
    await monter({ ouvert: true });
    const choisis: number[] = [];
    fixture.componentInstance.outil.subscribe((index) => choisis.push(index));
    outils()[1].click();
    await fixture.whenStable();
    expect(choisis).toEqual([1]);
    expect(fixture.componentInstance.ouvert()).toBe(false);
  });

  it('pose la barre en bas de l’écran avec `fixe`', async () => {
    await monter({ fixe: true });
    expect(nav().dataset['fixe']).toBe('true');
  });
});
