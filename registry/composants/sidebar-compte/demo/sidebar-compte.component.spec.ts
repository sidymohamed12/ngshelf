import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ElementCompte, SidebarCompteComponent } from '../sidebar-compte.component';

const ELEMENTS: readonly ElementCompte[] = [
  { libelle: 'Tableau de bord', icone: 'M4 11l8-7 8 7' },
  { libelle: 'Messages', icone: 'M5 5h14', href: '/messages', badge: 3 },
  { libelle: 'Paramètres', icone: 'M12 3v3', route: '/parametres', badge: 0 },
];

describe('SidebarCompteComponent', () => {
  let fixture: ComponentFixture<SidebarCompteComponent>;
  let racine: HTMLElement;

  const q = (sel: string): HTMLElement | null => racine.querySelector<HTMLElement>(sel);
  const tous = (sel: string): HTMLElement[] => [...racine.querySelectorAll<HTMLElement>(sel)];
  const avatar = (): HTMLElement => q('button[aria-controls]') as HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    fixture = TestBed.createComponent(SidebarCompteComponent);
    fixture.componentRef.setInput('elements', ELEMENTS);
    fixture.componentRef.setInput('utilisateur', { nom: 'Awa Diop', role: 'Cheffe de projet' });
    for (const [nom, valeur] of Object.entries(entrees)) fixture.componentRef.setInput(nom, valeur);
    racine = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  }

  it('rend la navigation nommée et un lien par élément, avec son libellé', async () => {
    await monter();
    expect(q('nav')?.getAttribute('aria-label')).toBe('Navigation principale');
    const liens = tous('nav a');
    expect(liens).toHaveLength(3);
    expect(liens[1].textContent).toContain('Messages');
  });

  it('affiche le profil, avec des initiales calculées depuis le nom', async () => {
    await monter();
    expect(q('aside')?.textContent).toContain('Awa Diop');
    expect(q('aside')?.textContent).toContain('Cheffe de projet');
    expect(avatar().textContent?.trim()).toBe('AD');
  });

  it('préfère les initiales données et ne garde que deux lettres sinon', async () => {
    await monter({ utilisateur: { nom: 'Cheikh Anta Diop', role: 'Historien', initiales: 'CA' } });
    expect(avatar().textContent?.trim()).toBe('CA');
    fixture.componentRef.setInput('utilisateur', { nom: 'Cheikh Anta Diop', role: 'Historien' });
    await fixture.whenStable();
    expect(avatar().textContent?.trim()).toBe('CA');
  });

  it('affiche l’espace de travail dans le pied', async () => {
    await monter({ espace: 'Agence Dakar' });
    expect(q('aside')?.textContent).toContain('Agence Dakar');
  });

  it('donne un href aux liens ordinaires et résout les routes', async () => {
    await monter();
    const liens = tous('nav a');
    expect(liens[0].getAttribute('href')).toBe('#');
    expect(liens[1].getAttribute('href')).toBe('/messages');
    expect(liens[2].getAttribute('href')).toBe('/parametres');
  });

  it('affiche la pastille seulement quand le comptage est positif', async () => {
    await monter();
    const liens = tous('nav a');
    expect(liens[1].textContent).toContain('3');
    expect(liens[2].textContent?.trim()).toBe('Paramètres');
  });

  it('marque l’élément actif et borne un index hors limites', async () => {
    await monter({ actif: 1 });
    expect(tous('nav a')[1].getAttribute('aria-current')).toBe('page');
    fixture.componentRef.setInput('actif', 9);
    await fixture.whenStable();
    expect(tous('nav a')[2].getAttribute('data-actif')).toBe('true');
  });

  it('émet la déconnexion et referme le tiroir', async () => {
    await monter({ ouvert: true });
    let emissions = 0;
    fixture.componentInstance.deconnexion.subscribe(() => emissions++);
    tous('aside button').at(-1)?.click();
    await fixture.whenStable();
    expect(emissions).toBe(1);
    expect(fixture.componentInstance.ouvert()).toBe(false);
  });

  it('change d’élément actif au clic et referme le tiroir', async () => {
    await monter({ ouvert: true, actif: 2 });
    tous('nav a')[0].click();
    await fixture.whenStable();
    expect(fixture.componentInstance.actif()).toBe(0);
    expect(fixture.componentInstance.ouvert()).toBe(false);
  });

  it('ouvre et ferme le tiroir avec l’avatar, en annonçant son état', async () => {
    await monter();
    expect(avatar().getAttribute('aria-expanded')).toBe('false');
    expect(avatar().getAttribute('aria-label')).toBe('Ouvrir le menu du compte');
    expect(avatar().getAttribute('aria-controls')).toBe(q('aside')?.id);
    avatar().click();
    await fixture.whenStable();
    expect(q('[data-ouvert]')?.dataset['ouvert']).toBe('true');
    expect(avatar().getAttribute('aria-label')).toBe('Fermer le menu du compte');
    avatar().click();
    await fixture.whenStable();
    expect(fixture.componentInstance.ouvert()).toBe(false);
  });

  it('referme avec Échap, avec le bouton de fermeture et en cliquant sur le voile', async () => {
    await monter({ ouvert: true });
    q('[data-ouvert]')?.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
    );
    await fixture.whenStable();
    expect(fixture.componentInstance.ouvert()).toBe(false);
    fixture.componentRef.setInput('ouvert', true);
    await fixture.whenStable();
    q('aside button[aria-label="Fermer le menu du compte"]')?.click();
    await fixture.whenStable();
    expect(fixture.componentInstance.ouvert()).toBe(false);
    fixture.componentRef.setInput('ouvert', true);
    await fixture.whenStable();
    q('button[aria-hidden="true"]')?.click();
    await fixture.whenStable();
    expect(fixture.componentInstance.ouvert()).toBe(false);
  });

  it('garde le focus dans le tiroir ouvert avec Tab', async () => {
    await monter({ ouvert: true });
    const cibles = tous('aside a, aside button');
    const derniere = cibles[cibles.length - 1];
    derniere.focus();
    const evenement = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true });
    derniere.dispatchEvent(evenement);
    expect(evenement.defaultPrevented).toBe(true);
  });
});
