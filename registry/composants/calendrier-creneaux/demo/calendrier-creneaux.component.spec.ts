import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CalendrierCreneauxComponent } from '../calendrier-creneaux.component';

describe('CalendrierCreneauxComponent', () => {
  let fixture: ComponentFixture<CalendrierCreneauxComponent>;
  let racine: HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(CalendrierCreneauxComponent);
    for (const [nom, valeur] of Object.entries({
      libelle: 'Rendez-vous',
      jours: [
        { date: '2027-01-04', heures: ['09:00', '10:00'] },
        { date: '2027-01-05', heures: [] },
      ],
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

  it('nomme les jours en français et choisit un créneau', async () => {
    await monter();
    expect(onglets()[0]?.getAttribute('aria-label')).toBe('lundi 4 janvier');
    racine.querySelectorAll<HTMLElement>('[aria-pressed]')[1]?.click();
    await fixture.whenStable();
    expect(fixture.componentInstance.choix()).toBe('2027-01-04T10:00');
    expect(racine.querySelector('[aria-pressed="true"]')?.textContent?.trim()).toBe('10:00');
  });

  it('change de jour aux flèches et le dit complet', async () => {
    await monter();
    racine
      .querySelector('[role="tablist"]')
      ?.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
    await fixture.whenStable();
    expect(racine.querySelector('[data-etat="ici"]')?.textContent).toContain('Complet');
    expect(document.activeElement).toBe(onglets()[1]);
  });
});
