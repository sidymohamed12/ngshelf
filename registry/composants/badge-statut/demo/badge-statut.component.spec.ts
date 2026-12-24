import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BadgeStatutComponent } from '../badge-statut.component';

describe('BadgeStatutComponent', () => {
  let fixture: ComponentFixture<BadgeStatutComponent>;
  let racine: HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(BadgeStatutComponent);
    for (const [nom, valeur] of Object.entries({
      statuts: [
        { cle: 'a', libelle: 'Reçue', ton: 'neutre' },
        { cle: 'b', libelle: 'En route', ton: 'cours' },
        { cle: 'c', libelle: 'Livrée', ton: 'succes' },
      ],
      actuel: 'a',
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

  const etats = (): (string | undefined)[] =>
    [...racine.querySelectorAll<HTMLElement>('[data-etat]')].map((une) => une.dataset['etat']);

  it('relaie les statuts et annonce le nouveau', async () => {
    await monter();
    expect(etats()).toEqual(['ici', 'attente', 'attente']);
    fixture.componentRef.setInput('actuel', 'c');
    await fixture.whenStable();
    expect(etats()).toEqual(['sorti', 'attente', 'ici']);
    expect(racine.querySelector('[role="status"]')?.textContent).toBe('Livrée');
    expect(racine.querySelector('[data-ton]')?.getAttribute('data-ton')).toBe('succes');
  });
});
