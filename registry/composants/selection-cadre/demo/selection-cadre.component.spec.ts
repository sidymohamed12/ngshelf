import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SelectionCadreComponent } from '../selection-cadre.component';

describe('SelectionCadreComponent', () => {
  let fixture: ComponentFixture<SelectionCadreComponent>;
  let racine: HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(SelectionCadreComponent);
    for (const [nom, valeur] of Object.entries({
      libelle: 'Chambre',
      valeur: '',
      choix: ['cour', 'jardin'].map((valeur) => ({ valeur, nom: valeur })),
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

  it('ne pose le cadre qu’une fois un choix fait', async () => {
    await monter();
    const pose = (): boolean => racine.querySelector('[data-pose]') !== null;
    expect(pose()).toBe(false);
    racine.querySelectorAll('input')[1]?.click();
    await fixture.whenStable();
    expect(fixture.componentInstance.valeur()).toBe('jardin');
    expect(pose()).toBe(true);
  });

  it('coche le bouton radio de la valeur donnée', async () => {
    await monter({ valeur: 'cour' });
    expect(racine.querySelector<HTMLInputElement>('input:checked')?.value).toBe('cour');
  });
});
