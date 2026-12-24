import { ComponentFixture, TestBed } from '@angular/core/testing';
import { OngletsIntercalairesComponent } from '../onglets-intercalaires.component';

describe('OngletsIntercalairesComponent', () => {
  let fixture: ComponentFixture<OngletsIntercalairesComponent>;
  let racine: HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(OngletsIntercalairesComponent);
    for (const [nom, valeur] of Object.entries({
      libelle: 'Séjour',
      onglets: ['A', 'B', 'C'].map((libelle) => ({ libelle, titre: libelle, texte: 'x' })),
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
    [...racine.querySelectorAll<HTMLElement>('[role="tabpanel"]')].map((un) => un.dataset['etat']);

  it('ouvre au clic et aux flèches, dans le bon sens', async () => {
    await monter();
    racine.querySelectorAll<HTMLElement>('[role="tab"]')[1]?.click();
    await fixture.whenStable();
    expect(etats()).toEqual(['sorti', 'ici', 'attente']);
    racine
      .querySelector('[role="tablist"]')
      ?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home' }));
    await fixture.whenStable();
    expect(etats()).toEqual(['ici', 'sorti', 'attente']);
    expect((racine.firstElementChild as HTMLElement).style.getPropertyValue('--sens')).toBe('-1');
    expect(document.activeElement?.textContent?.trim()).toBe('A');
  });
});
