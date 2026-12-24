import { ComponentFixture, TestBed } from '@angular/core/testing';
import { EquipePrenomsComponent } from '../equipe-prenoms.component';

describe('EquipePrenomsComponent', () => {
  let fixture: ComponentFixture<EquipePrenomsComponent>;
  let racine: HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(EquipePrenomsComponent);
    for (const [nom, valeur] of Object.entries({
      titre: 'L’équipe',
      personnes: ['Awa', 'Paul'].map((prenom) => ({ prenom, role: 'Accueil', image: 'a.jpg' })),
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
    [...racine.querySelectorAll<HTMLElement>('[data-etat]')].map((un) => un.dataset['etat']);

  it('échange le titre et les prénoms', async () => {
    await monter();
    expect(etats()).toEqual(['ici', 'attente', 'attente']);
    racine.querySelectorAll('button')[1]?.focus();
    await fixture.whenStable();
    expect(etats()).toEqual(['sorti', 'attente', 'ici']);
    racine.querySelector('ul')?.dispatchEvent(new Event('pointerleave'));
    await fixture.whenStable();
    expect(etats()).toEqual(['ici', 'attente', 'sorti']);
  });

  it('nomme chaque portrait', async () => {
    await monter();
    expect(racine.querySelector('button')?.getAttribute('aria-label')).toBe('Awa, Accueil');
  });
});
