import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ElementFlottant, SidebarFlottanteComponent } from '../sidebar-flottante.component';

const ELEMENTS: readonly ElementFlottant[] = [
  { libelle: 'Accueil', icone: 'M4 11l8-7 8 7' },
  { libelle: 'Messages', icone: 'M5 5h14', href: '/messages', badge: 3 },
  { libelle: 'Réglages', icone: 'M12 3v3', route: '/reglages', badge: 0 },
];

describe('SidebarFlottanteComponent', () => {
  let fixture: ComponentFixture<SidebarFlottanteComponent>;
  let racine: HTMLElement;

  const q = (sel: string): HTMLElement | null => racine.querySelector<HTMLElement>(sel);
  const tous = (sel: string): HTMLElement[] => [...racine.querySelectorAll<HTMLElement>(sel)];
  const liens = (): HTMLElement[] => tous('nav li > a');
  const bouton = (): HTMLElement => q('button[aria-controls]') as HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    fixture = TestBed.createComponent(SidebarFlottanteComponent);
    fixture.componentRef.setInput('elements', ELEMENTS);
    for (const [nom, valeur] of Object.entries(entrees)) fixture.componentRef.setInput(nom, valeur);
    racine = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  }

  it('rend la navigation nommée et un lien par élément, avec son libellé', async () => {
    await monter();
    expect(q('nav')?.getAttribute('aria-label')).toBe('Navigation principale');
    expect(liens()).toHaveLength(3);
    expect(liens()[1].textContent).toContain('Messages');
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

  it('pose l’index actif dans la variable de la pastille glissante', async () => {
    await monter({ actif: 1 });
    expect(q('nav div[style]')?.style.getPropertyValue('--i')).toBe('1');
    fixture.componentRef.setInput('actif', 2);
    await fixture.whenStable();
    expect(q('nav div[style]')?.style.getPropertyValue('--i')).toBe('2');
  });

  it('marque l’élément actif et borne un index hors limites', async () => {
    await monter({ actif: 1 });
    expect(liens()[1].getAttribute('aria-current')).toBe('page');
    fixture.componentRef.setInput('actif', 9);
    await fixture.whenStable();
    expect(liens()[2].getAttribute('data-actif')).toBe('true');
  });

  it('change d’élément actif au clic et referme la capsule', async () => {
    await monter({ ouvert: true, actif: 2 });
    liens()[0].click();
    await fixture.whenStable();
    expect(fixture.componentInstance.actif()).toBe(0);
    expect(fixture.componentInstance.ouvert()).toBe(false);
  });

  it('nomme le bouton avec son action et l’élément actif', async () => {
    await monter({ actif: 1 });
    expect(bouton().getAttribute('aria-label')).toBe('Ouvrir le menu (Messages)');
    expect(bouton().textContent).toContain('Messages');
    bouton().click();
    await fixture.whenStable();
    expect(bouton().getAttribute('aria-label')).toBe('Fermer le menu (Messages)');
  });

  it('déplie et replie la capsule avec le bouton, en annonçant son état', async () => {
    await monter();
    expect(bouton().getAttribute('aria-expanded')).toBe('false');
    expect(bouton().getAttribute('aria-controls')).toBe(q('nav > div')?.id);
    bouton().click();
    await fixture.whenStable();
    expect(q('[data-ouvert]')?.dataset['ouvert']).toBe('true');
    expect(bouton().getAttribute('aria-expanded')).toBe('true');
    bouton().click();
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

  it('garde le focus dans la capsule ouverte avec Tab', async () => {
    await monter({ ouvert: true });
    const cibles = tous('aside a, aside button');
    const derniere = cibles[cibles.length - 1];
    derniere.focus();
    const evenement = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true });
    derniere.dispatchEvent(evenement);
    expect(evenement.defaultPrevented).toBe(true);
  });
});
