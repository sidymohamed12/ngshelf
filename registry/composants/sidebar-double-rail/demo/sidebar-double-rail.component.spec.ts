import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { SectionRail, SidebarDoubleRailComponent } from '../sidebar-double-rail.component';

const SECTIONS: readonly SectionRail[] = [
  {
    id: 'projets',
    libelle: 'Projets',
    icone: 'M4 7h6l2 2h8',
    liens: [
      { id: 'actifs', libelle: 'Actifs', badge: 3 },
      { id: 'archives', libelle: 'Archivés', href: '/archives', badge: 0 },
    ],
  },
  {
    id: 'messages',
    libelle: 'Messages',
    icone: 'M5 5h14',
    badge: 4,
    liens: [{ id: 'recus', libelle: 'Reçus', route: '/recus' }],
  },
];

describe('SidebarDoubleRailComponent', () => {
  let fixture: ComponentFixture<SidebarDoubleRailComponent>;
  let racine: HTMLElement;

  const q = (sel: string): HTMLElement | null => racine.querySelector<HTMLElement>(sel);
  const tous = (sel: string): HTMLElement[] => [...racine.querySelectorAll<HTMLElement>(sel)];
  const boutons = (): HTMLElement[] => tous('nav button');
  const liens = (): HTMLElement[] => tous('aside a');

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    fixture = TestBed.createComponent(SidebarDoubleRailComponent);
    fixture.componentRef.setInput('sections', SECTIONS);
    for (const [nom, valeur] of Object.entries(entrees)) fixture.componentRef.setInput(nom, valeur);
    racine = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  }

  it('rend le rail nommé avec un bouton par section et sa pastille', async () => {
    await monter();
    expect(q('nav')?.getAttribute('aria-label')).toBe('Sections');
    expect(boutons()).toHaveLength(2);
    expect(boutons()[1].getAttribute('aria-label')).toBe('Messages');
    expect(boutons()[1].textContent).toContain('4');
    expect(boutons()[0].textContent).not.toMatch(/\d/);
  });

  it('affiche dans le second panneau les liens de la première section', async () => {
    await monter();
    expect(q('aside')?.getAttribute('aria-label')).toBe('Liens de Projets');
    expect(q('aside h2')?.textContent?.trim()).toBe('Projets');
    expect(liens().map((l) => l.textContent?.trim())).toEqual(['Actifs3', 'Archivés']);
  });

  it('annonce la section courante avec aria-pressed', async () => {
    await monter();
    expect(boutons()[0].getAttribute('aria-pressed')).toBe('true');
    expect(boutons()[1].getAttribute('aria-pressed')).toBe('false');
    expect(boutons()[0].getAttribute('aria-controls')).toBe(q('aside')?.id);
  });

  it('change de section au clic et met à jour le modèle et le panneau', async () => {
    await monter();
    boutons()[1].click();
    await fixture.whenStable();
    expect(fixture.componentInstance.section()).toBe(1);
    expect(boutons()[1].getAttribute('aria-pressed')).toBe('true');
    expect(q('aside h2')?.textContent?.trim()).toBe('Messages');
    expect(liens()).toHaveLength(1);
  });

  it('borne un index de section hors limites', async () => {
    await monter({ section: 9 });
    expect(q('aside h2')?.textContent?.trim()).toBe('Messages');
  });

  it('donne un href aux liens ordinaires et résout les routes', async () => {
    await monter();
    expect(liens()[0].getAttribute('href')).toBe('#');
    expect(liens()[1].getAttribute('href')).toBe('/archives');
    boutons()[1].click();
    await fixture.whenStable();
    expect(liens()[0].getAttribute('href')).toBe('/recus');
  });

  it('marque le lien actif et change de lien actif au clic en refermant la feuille', async () => {
    await monter({ actif: 'actifs', ouvert: true });
    expect(liens()[0].getAttribute('aria-current')).toBe('page');
    liens()[0].click();
    await fixture.whenStable();
    expect(fixture.componentInstance.actif()).toBe('actifs');
    expect(fixture.componentInstance.ouvert()).toBe(false);
  });

  it('ouvre la feuille au toucher d’une section et la referme au second toucher', async () => {
    await monter();
    boutons()[0].click();
    await fixture.whenStable();
    expect(q('[data-ouvert]')?.dataset['ouvert']).toBe('true');
    boutons()[0].click();
    await fixture.whenStable();
    expect(fixture.componentInstance.ouvert()).toBe(false);
  });

  it('garde la feuille ouverte quand on passe à une autre section', async () => {
    await monter({ ouvert: true });
    boutons()[1].click();
    await fixture.whenStable();
    expect(fixture.componentInstance.ouvert()).toBe(true);
    expect(fixture.componentInstance.section()).toBe(1);
  });

  it('referme avec Échap en rendant le focus au bouton de la section, et avec le voile', async () => {
    await monter({ ouvert: true, section: 1 });
    q('[data-ouvert]')?.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
    );
    await fixture.whenStable();
    expect(fixture.componentInstance.ouvert()).toBe(false);
    expect(racine.ownerDocument.activeElement).toBe(boutons()[1]);
    fixture.componentRef.setInput('ouvert', true);
    await fixture.whenStable();
    q('button[aria-hidden="true"]')?.click();
    await fixture.whenStable();
    expect(fixture.componentInstance.ouvert()).toBe(false);
  });
});
