import { ComponentFixture, TestBed } from '@angular/core/testing';
import { OngletsElastiquesComponent } from '../onglets-elastiques.component';

describe('OngletsElastiquesComponent', () => {
  let fixture: ComponentFixture<OngletsElastiquesComponent>;
  let racine: HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(OngletsElastiquesComponent);
    for (const [nom, valeur] of Object.entries({
      libelle: 'Fiche',
      onglets: ['A', 'B', 'C'].map((nom) => ({ libelle: nom, contenu: 'Texte ' + nom })),
      ...entrees,
    })) {
      fixture.componentRef.setInput(nom, valeur);
    }
    racine = fixture.nativeElement as HTMLElement;
    document.body.append(racine);
    await fixture.whenStable();
  }
  afterEach(() => {
    racine.remove();
    vi.restoreAllMocks();
  });

  const onglets = (): HTMLElement[] => [...racine.querySelectorAll<HTMLElement>('[role="tab"]')];
  async function presser(key: string): Promise<void> {
    onglets()
      .find((onglet) => onglet.tabIndex === 0)
      ?.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
    await fixture.whenStable();
  }

  it('n’a qu’un onglet dans l’ordre de tabulation, relié à son panneau', async () => {
    await monter({ actif: 1 });
    expect(onglets().map((onglet) => onglet.tabIndex)).toEqual([-1, 0, -1]);
    const panneau = racine.querySelector('#' + onglets()[1]?.getAttribute('aria-controls'));
    expect(panneau?.textContent?.trim()).toBe('Texte B');
    expect(panneau?.hasAttribute('data-cote')).toBe(false);
  });

  it('suit les flèches en boucle, Début et Fin, avec le focus', async () => {
    await monter();
    await presser('ArrowLeft');
    expect(fixture.componentInstance.actif()).toBe(2);
    expect(document.activeElement).toBe(onglets()[2]);
    await presser('ArrowRight');
    expect(fixture.componentInstance.actif()).toBe(0);
    await presser('End');
    expect(fixture.componentInstance.actif()).toBe(2);
  });
});
