import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PanneauDepartsComponent } from '../panneau-departs.component';

describe('PanneauDepartsComponent', () => {
  let fixture: ComponentFixture<PanneauDepartsComponent>;
  let racine: HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(PanneauDepartsComponent);
    for (const [nom, valeur] of Object.entries({
      titre: 'Programme',
      jours: [
        { nom: 'Jeudi', lignes: [{ heure: '19:00', lieu: 'Cour', titre: 'Kora' }] },
        { nom: 'Vendredi', lignes: [{ heure: '20:00', lieu: 'Quai', titre: 'Bal' }] },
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

  const affiche = (): string =>
    [...racine.querySelectorAll('[data-lettre]')]
      .map((lettre) => lettre.textContent)
      .join('')
      .trim();

  it('passe par d’autres lettres, puis affiche le bon jour', async () => {
    await monter();
    expect(affiche()).toBe('19:00COURKORA');
    racine.querySelectorAll('button')[1]?.click();
    await fixture.whenStable();
    expect(racine.querySelector('ul')?.textContent).toContain('20:00, Bal, Quai');
    await vi.waitFor(() => expect(affiche()).toBe('20:00QUAIBAL'), 4000);
  });

  it('change d’un coup sans mouvement', async () => {
    await monter({ animations: false });
    racine.querySelectorAll('button')[1]?.click();
    await fixture.whenStable();
    expect(affiche()).toBe('20:00QUAIBAL');
  });
});
