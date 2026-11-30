import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { NavbarLateraleComponent, ElementLateral } from '../navbar-laterale.component';

const ELEMENTS: readonly ElementLateral[] = [
  { libelle: 'Accueil', icone: 'M4 11l8-7 8 7' },
  { libelle: 'Messages', icone: 'M5 5h14', href: '/messages', badge: 3 },
  { libelle: 'Réglages', icone: 'M12 3v3', route: '/reglages', badge: 0 },
];

describe('NavbarLateraleComponent', () => {
  let fixture: ComponentFixture<NavbarLateraleComponent>;
  let racine: HTMLElement;

  const q = (sel: string): HTMLElement | null => racine.querySelector<HTMLElement>(sel);
  const tous = (sel: string): HTMLElement[] => [...racine.querySelectorAll<HTMLElement>(sel)];
  const burger = (): HTMLElement => q('button[aria-controls]') as HTMLElement;
  const epingle = (): HTMLElement => q('button[aria-pressed]') as HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    fixture = TestBed.createComponent(NavbarLateraleComponent);
    fixture.componentRef.setInput('elements', ELEMENTS);
    for (const [nom, valeur] of Object.entries(entrees)) fixture.componentRef.setInput(nom, valeur);
    racine = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  }

  it('rend la navigation nommée et un lien par élément, avec son libellé', async () => {
    await monter();
    expect(q('nav')?.getAttribute('aria-label')).toBe('Navigation principale');
    const liens = tous('aside li > a');
    expect(liens).toHaveLength(3);
    expect(liens[1].textContent).toContain('Messages');
  });

  it('donne un href aux liens ordinaires et résout les routes', async () => {
    await monter();
    const liens = tous('aside li > a');
    expect(liens[0].getAttribute('href')).toBe('#');
    expect(liens[1].getAttribute('href')).toBe('/messages');
    expect(liens[2].getAttribute('href')).toBe('/reglages');
  });

  it('affiche la pastille seulement quand le comptage est positif', async () => {
    await monter();
    const liens = tous('aside li > a');
    expect(liens[1].textContent).toContain('3');
    expect(liens[2].querySelector('svg + span')).toBeNull();
  });

  it('marque l’élément actif et borne un index hors limites', async () => {
    await monter({ actif: 1 });
    expect(tous('aside li > a')[1].getAttribute('aria-current')).toBe('page');
    fixture.componentRef.setInput('actif', 9);
    await fixture.whenStable();
    expect(tous('aside li > a')[2].getAttribute('data-actif')).toBe('true');
  });

  it('change d’élément actif au clic et referme le tiroir', async () => {
    await monter({ ouvert: true });
    tous('aside li > a')[1].click();
    await fixture.whenStable();
    expect(fixture.componentInstance.actif()).toBe(1);
    expect(fixture.componentInstance.ouvert()).toBe(false);
  });

  it('ouvre et ferme le tiroir avec le bouton, en annonçant son état', async () => {
    await monter();
    expect(burger().getAttribute('aria-expanded')).toBe('false');
    expect(burger().getAttribute('aria-label')).toBe('Ouvrir le menu');
    expect(burger().getAttribute('aria-controls')).toBe(q('aside')?.id);
    burger().click();
    await fixture.whenStable();
    expect(q('[data-ouvert]')?.dataset['ouvert']).toBe('true');
    expect(burger().getAttribute('aria-label')).toBe('Fermer le menu');
    burger().click();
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

  it('épingle et détache le rail, en annonçant son état', async () => {
    await monter();
    expect(epingle().getAttribute('aria-pressed')).toBe('false');
    expect(epingle().getAttribute('aria-label')).toBe('Épingler le menu');
    epingle().click();
    await fixture.whenStable();
    expect(fixture.componentInstance.epingle()).toBe(true);
    expect(q('[data-epingle]')?.dataset['epingle']).toBe('true');
    expect(epingle().getAttribute('aria-label')).toBe('Détacher le menu');
  });
});
