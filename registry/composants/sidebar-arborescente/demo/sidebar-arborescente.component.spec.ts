import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { NoeudArbre, SidebarArborescenteComponent } from '../sidebar-arborescente.component';

const NOEUDS: readonly NoeudArbre[] = [
  { id: 'accueil', libelle: 'Accueil', icone: 'M4 11l8-7 8 7' },
  {
    id: 'projets',
    libelle: 'Projets',
    icone: 'M4 7h6l2 2h8',
    enfants: [
      { id: 'actifs', libelle: 'Actifs', badge: 3 },
      { id: 'archives', libelle: 'Archivés', href: '/archives' },
    ],
  },
  { id: 'reglages', libelle: 'Réglages', route: '/reglages', badge: 0 },
];

describe('SidebarArborescenteComponent', () => {
  let fixture: ComponentFixture<SidebarArborescenteComponent>;
  let racine: HTMLElement;

  const q = (sel: string): HTMLElement | null => racine.querySelector<HTMLElement>(sel);
  const tous = (sel: string): HTMLElement[] => [...racine.querySelectorAll<HTMLElement>(sel)];
  const groupe = (): HTMLElement => q('button[aria-controls][data-contient]') as HTMLElement;
  const declencheur = (): HTMLElement =>
    q('button[aria-label][aria-expanded]:not([data-contient])') as HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    fixture = TestBed.createComponent(SidebarArborescenteComponent);
    fixture.componentRef.setInput('noeuds', NOEUDS);
    for (const [nom, valeur] of Object.entries(entrees)) fixture.componentRef.setInput(nom, valeur);
    racine = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  }

  it('rend la navigation nommée, les liens de premier niveau et la section repliable', async () => {
    await monter();
    expect(q('nav')?.getAttribute('aria-label')).toBe('Navigation principale');
    expect(groupe().textContent).toContain('Projets');
    expect(tous('a[data-niveau="1"]')).toHaveLength(2);
    expect(tous('a[data-niveau="2"]')).toHaveLength(2);
  });

  it('plie par défaut et annonce l’état de la section avec aria-expanded', async () => {
    await monter();
    expect(groupe().getAttribute('aria-expanded')).toBe('false');
    expect(q('[data-deplie]')?.dataset['deplie']).toBe('false');
    expect(groupe().getAttribute('aria-controls')).toBe(q('[data-deplie]')?.id);
  });

  it('déplie et replie une section au clic, en mettant à jour le modèle', async () => {
    await monter();
    groupe().click();
    await fixture.whenStable();
    expect(fixture.componentInstance.deplies()).toEqual(['projets']);
    expect(groupe().getAttribute('aria-expanded')).toBe('true');
    groupe().click();
    await fixture.whenStable();
    expect(fixture.componentInstance.deplies()).toEqual([]);
  });

  it('respecte les sections dépliées au départ', async () => {
    await monter({ deplies: ['projets'] });
    expect(q('[data-deplie]')?.dataset['deplie']).toBe('true');
  });

  it('marque l’élément actif et signale la section qui le contient', async () => {
    await monter({ actif: 'actifs' });
    expect(q('a[data-actif="true"]')?.textContent).toContain('Actifs');
    expect(q('a[data-actif="true"]')?.getAttribute('aria-current')).toBe('page');
    expect(groupe().dataset['contient']).toBe('true');
  });

  it('donne un href aux liens et résout les routes', async () => {
    await monter();
    const liens = tous('a[data-niveau]');
    expect(liens[0].getAttribute('href')).toBe('#');
    expect(liens[2].getAttribute('href')).toBe('/archives');
    expect(liens[3].getAttribute('href')).toBe('/reglages');
  });

  it('affiche la pastille seulement quand le comptage est positif', async () => {
    await monter();
    const liens = tous('a[data-niveau]');
    expect(liens[1].textContent).toContain('3');
    expect(liens[3].textContent?.trim()).toBe('Réglages');
  });

  it('change d’élément actif au clic et referme la feuille', async () => {
    await monter({ ouvert: true });
    tous('a[data-niveau="2"]')[0].click();
    await fixture.whenStable();
    expect(fixture.componentInstance.actif()).toBe('actifs');
    expect(fixture.componentInstance.ouvert()).toBe(false);
  });

  it('ouvre et ferme la feuille avec le bouton, en annonçant son état', async () => {
    await monter();
    expect(declencheur().getAttribute('aria-expanded')).toBe('false');
    expect(declencheur().getAttribute('aria-label')).toBe('Ouvrir le menu');
    expect(declencheur().getAttribute('aria-controls')).toBe(q('aside')?.id);
    declencheur().click();
    await fixture.whenStable();
    expect(q('[data-ouvert]')?.dataset['ouvert']).toBe('true');
    expect(declencheur().getAttribute('aria-label')).toBe('Fermer le menu');
    declencheur().click();
    await fixture.whenStable();
    expect(fixture.componentInstance.ouvert()).toBe(false);
  });

  it('referme avec Échap et en cliquant sur le voile', async () => {
    await monter({ ouvert: true });
    q('[data-ouvert]')?.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
    );
    await fixture.whenStable();
    expect(fixture.componentInstance.ouvert()).toBe(false);
    fixture.componentRef.setInput('ouvert', true);
    await fixture.whenStable();
    q('button[aria-hidden="true"]')?.click();
    await fixture.whenStable();
    expect(fixture.componentInstance.ouvert()).toBe(false);
  });

  it('garde le focus dans la feuille ouverte avec Tab', async () => {
    await monter({ ouvert: true });
    const cibles = tous('aside a, aside button');
    expect(cibles.length).toBeGreaterThan(1);
    const derniere = cibles[cibles.length - 1];
    derniere.focus();
    const evenement = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true });
    derniere.dispatchEvent(evenement);
    expect(evenement.defaultPrevented).toBe(true);
  });
});
