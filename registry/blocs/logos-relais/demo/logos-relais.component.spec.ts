import { ComponentFixture, TestBed } from '@angular/core/testing';
import { LogosRelaisComponent } from '../logos-relais.component';

describe('LogosRelaisComponent', () => {
  let fixture: ComponentFixture<LogosRelaisComponent>;
  let racine: HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(LogosRelaisComponent);
    for (const [nom, valeur] of Object.entries({
      titre: 'Clients',
      places: 2,
      intervalle: 20,
      logos: ['A', 'B', 'C', 'D', 'E'].map((nom) => ({ nom, image: nom + '.svg' })),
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

  const etats = (): string[] =>
    [...racine.querySelectorAll('ul')].map((equipe) => equipe.dataset['etat'] ?? '');

  it('passe le relais d’une équipe à la suivante', async () => {
    await monter();
    expect(etats()).toHaveLength(3);
    await vi.waitFor(() => expect(etats()).toEqual(['sorti', 'ici', 'attente']), {
      interval: 2,
      timeout: 4000,
    });
    await vi.waitFor(() => expect(etats()).toEqual(['ici', 'attente', 'sorti']), {
      interval: 2,
      timeout: 4000,
    });
  });

  it('s’arrête avec le bouton', async () => {
    await monter({ intervalle: 60 });
    racine.querySelector('button')?.click();
    await fixture.whenStable();
    await new Promise((fini) => setTimeout(fini, 150));
    expect(etats()).toEqual(['ici', 'attente', 'attente']);
    expect(racine.querySelector('button')?.textContent?.trim()).toBe('Reprendre le relais');
  });

  it('montre tous les logos ensemble sans mouvement', async () => {
    await monter({ animations: false });
    expect(racine.querySelector('section')?.hasAttribute('data-fige')).toBe(true);
    expect(racine.querySelector('button')).toBeNull();
  });
});
