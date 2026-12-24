import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ChampEtiquettesComponent } from '../champ-etiquettes.component';

describe('ChampEtiquettesComponent', () => {
  let fixture: ComponentFixture<ChampEtiquettesComponent>;
  let racine: HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(ChampEtiquettesComponent);
    for (const [nom, valeur] of Object.entries({
      libelle: 'Envies',
      valeurs: ['Montagne'],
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

  const champ = (): HTMLInputElement => racine.querySelector('input') as HTMLInputElement;
  const textes = (): (string | undefined)[] =>
    [...racine.querySelectorAll('li:not([inert])')].map((une) => une.textContent?.trim());
  async function frapper(key: string, valeur = ''): Promise<void> {
    champ().value = valeur;
    champ().dispatchEvent(new KeyboardEvent('keydown', { key, cancelable: true }));
    await fixture.whenStable();
  }

  it('ajoute avec Entrée et refuse un doublon', async () => {
    await monter();
    await frapper('Enter', ' Refuges ');
    expect(fixture.componentInstance.valeurs()).toEqual(['Montagne', 'Refuges']);
    expect(champ().value).toBe('');
    await frapper('Enter', 'refuges');
    expect(textes()).toEqual(['Montagne', 'Refuges']);
    expect(racine.querySelector('[role="status"]')?.textContent).toContain('déjà');
  });

  it('retire la dernière avec Retour arrière, après sa sortie', async () => {
    await monter({ valeurs: ['A', 'B'] });
    await frapper('Backspace');
    expect(fixture.componentInstance.valeurs()).toEqual(['A']);
    expect(racine.querySelectorAll('li[inert]')).toHaveLength(1);
    await vi.waitFor(() => expect(racine.querySelectorAll('li')).toHaveLength(1), 4000);
  });
});
