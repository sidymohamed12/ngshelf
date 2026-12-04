import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ElementCompact, SidebarCompacteInfoComponent } from '../sidebar-compacte-info.component';

const ELEMENTS: readonly ElementCompact[] = [
  { libelle: 'Accueil', icone: 'M4 11l8-7 8 7' },
  { libelle: 'Messages', icone: 'M5 5h14', href: '/messages', badge: 3 },
  { libelle: 'Projets', icone: 'M4 7h6', badge: 0 },
  { libelle: 'Agenda', icone: 'M5 6h14' },
  { libelle: 'Rapports', icone: 'M5 20V10' },
  { libelle: 'Réglages', icone: 'M12 3v3', route: '/reglages' },
];

describe('SidebarCompacteInfoComponent', () => {
  let fixture: ComponentFixture<SidebarCompacteInfoComponent>;
  let racine: HTMLElement;

  const q = (sel: string): HTMLElement | null => racine.querySelector<HTMLElement>(sel);
  const tous = (sel: string): HTMLElement[] => [...racine.querySelectorAll<HTMLElement>(sel)];
  const liensBarre = (): HTMLElement[] => tous('nav li > a');
  const liensFeuille = (): HTMLElement[] => tous('aside a');
  const plus = (): HTMLElement | null => q('button[aria-controls]');
  const masques = (): string[] =>
    tous('nav li[data-mobile]').map((li) => li.dataset['mobile'] as string);

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    fixture = TestBed.createComponent(SidebarCompacteInfoComponent);
    fixture.componentRef.setInput('elements', ELEMENTS);
    for (const [nom, valeur] of Object.entries(entrees)) fixture.componentRef.setInput(nom, valeur);
    racine = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  }

  it('rend la navigation nommée avec un lien par élément, icône et libellé', async () => {
    await monter();
    expect(q('nav')?.getAttribute('aria-label')).toBe('Navigation principale');
    expect(liensBarre()).toHaveLength(6);
    expect(liensBarre()[1].textContent).toContain('Messages');
  });

  it('donne un href aux liens ordinaires et résout les routes', async () => {
    await monter();
    expect(liensBarre()[0].getAttribute('href')).toBe('#');
    expect(liensBarre()[1].getAttribute('href')).toBe('/messages');
    expect(liensBarre()[5].getAttribute('href')).toBe('/reglages');
  });

  it('affiche la pastille de notification seulement quand le comptage est positif', async () => {
    await monter();
    expect(liensBarre()[1].textContent).toContain('3');
    expect(liensBarre()[2].textContent?.trim()).toBe('Projets');
  });

  it('limite la barre du bas à `maximum` entrées, « Plus » comprise', async () => {
    await monter();
    expect(masques()).toEqual(['visible', 'visible', 'visible', 'visible', 'cache', 'cache']);
    expect(plus()?.textContent).toContain('Plus');
    expect(liensFeuille().map((a) => a.textContent?.trim())).toEqual(['Rapports', 'Réglages']);
  });

  it('montre tout sans « Plus » quand les entrées tiennent dans la barre', async () => {
    await monter({ maximum: 6 });
    expect(masques().every((etat) => etat === 'visible')).toBe(true);
    expect(plus()).toBeNull();
    expect(q('aside')).toBeNull();
  });

  it('suit le nombre maximum demandé', async () => {
    await monter({ maximum: 3 });
    expect(masques().filter((etat) => etat === 'visible')).toHaveLength(2);
    expect(liensFeuille()).toHaveLength(4);
  });

  it('marque l’élément actif et borne un index hors limites', async () => {
    await monter({ actif: 1 });
    expect(liensBarre()[1].getAttribute('aria-current')).toBe('page');
    fixture.componentRef.setInput('actif', 99);
    await fixture.whenStable();
    expect(liensBarre()[5].getAttribute('data-actif')).toBe('true');
  });

  it('marque « Plus » quand l’élément actif est dans la feuille', async () => {
    await monter({ actif: 4 });
    expect(plus()?.getAttribute('data-actif')).toBe('true');
    fixture.componentRef.setInput('actif', 0);
    await fixture.whenStable();
    expect(plus()?.getAttribute('data-actif')).toBe('false');
  });

  it('ouvre et ferme la feuille avec « Plus », en annonçant son état', async () => {
    await monter();
    expect(plus()?.getAttribute('aria-expanded')).toBe('false');
    expect(plus()?.getAttribute('aria-controls')).toBe(q('aside')?.id);
    plus()?.click();
    await fixture.whenStable();
    expect(q('[data-ouvert]')?.dataset['ouvert']).toBe('true');
    expect(plus()?.getAttribute('aria-expanded')).toBe('true');
    plus()?.click();
    await fixture.whenStable();
    expect(fixture.componentInstance.ouvert()).toBe(false);
  });

  it('active un élément de la feuille avec son index d’origine et referme la feuille', async () => {
    await monter({ ouvert: true });
    liensFeuille()[0].click();
    await fixture.whenStable();
    expect(fixture.componentInstance.actif()).toBe(4);
    expect(fixture.componentInstance.ouvert()).toBe(false);
  });

  it('referme avec Échap en rendant le focus à « Plus », et avec le voile', async () => {
    await monter({ ouvert: true });
    q('[data-ouvert]')?.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
    );
    await fixture.whenStable();
    expect(fixture.componentInstance.ouvert()).toBe(false);
    expect(racine.ownerDocument.activeElement).toBe(plus());
    fixture.componentRef.setInput('ouvert', true);
    await fixture.whenStable();
    q('button[aria-hidden="true"]')?.click();
    await fixture.whenStable();
    expect(fixture.componentInstance.ouvert()).toBe(false);
  });
});
