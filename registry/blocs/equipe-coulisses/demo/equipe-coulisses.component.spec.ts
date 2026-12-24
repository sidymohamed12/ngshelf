import { ComponentFixture, TestBed } from '@angular/core/testing';
import { EquipeCoulissesComponent } from '../equipe-coulisses.component';

describe('EquipeCoulissesComponent', () => {
  let fixture: ComponentFixture<EquipeCoulissesComponent>;
  let racine: HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(EquipeCoulissesComponent);
    for (const [nom, valeur] of Object.entries({
      titre: 'Équipe',
      groupes: ['A', 'B', 'C'].map((nom) => ({
        nom,
        personnes: [{ nom: 'P' + nom, role: 'x', image: 'a.jpg' }],
      })),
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
    [...racine.querySelectorAll<HTMLElement>('ul')].map((groupe) => groupe.dataset['etat']);
  async function choisir(rang: number): Promise<void> {
    racine.querySelectorAll('button')[rang]?.click();
    await fixture.whenStable();
  }

  it('échange le groupe en scène avec le groupe choisi', async () => {
    await monter();
    expect(etats()).toEqual(['ici', 'attente', 'attente']);
    await choisir(1);
    expect(etats()).toEqual(['sorti', 'ici', 'attente']);
    await choisir(0);
    expect(etats()).toEqual(['ici', 'sorti', 'attente']);
    expect(racine.querySelector('button')?.getAttribute('aria-pressed')).toBe('true');
  });

  it('part du groupe demandé sans jouer de sortie', async () => {
    await monter({ actif: 2 });
    expect(etats()).toEqual(['attente', 'attente', 'ici']);
  });
});
