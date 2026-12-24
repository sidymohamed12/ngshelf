import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FonctionnalitesSuiviesComponent } from '../fonctionnalites-suivies.component';

describe('FonctionnalitesSuiviesComponent', () => {
  let fixture: ComponentFixture<FonctionnalitesSuiviesComponent>;
  let racine: HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(FonctionnalitesSuiviesComponent);
    for (const [nom, valeur] of Object.entries({
      titre: 'La brûlerie',
      etapes: ['A', 'B', 'C'].map((titre) => ({ titre, texte: 'x', image: titre + '.jpg' })),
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

  let signaler: (entrees: { target: Element; isIntersecting: boolean }[]) => void;

  beforeEach(() => {
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(rappel: typeof signaler) {
          signaler = rappel;
        }
        observe = vi.fn();
        disconnect = vi.fn();
      },
    );
  });
  afterEach(() => vi.unstubAllGlobals());
  const etats = (): (string | undefined)[] =>
    [...racine.querySelectorAll<HTMLElement>('[data-etat]')].map((un) => un.dataset['etat']);
  async function lire(rang: number): Promise<void> {
    signaler([{ target: racine.querySelectorAll('li')[rang] as Element, isIntersecting: true }]);
    await fixture.whenStable();
  }

  it('change de photo avec l’étape lue, dans les deux sens', async () => {
    await monter();
    const sens = (): string | undefined =>
      racine.querySelector<HTMLElement>('[style*="--sens"]')?.style.getPropertyValue('--sens');
    await lire(1);
    expect(etats()).toEqual(['sorti', 'ici', 'attente']);
    expect(sens()).toBe('1');
    await lire(0);
    expect(etats()).toEqual(['ici', 'sorti', 'attente']);
    expect(sens()).toBe('-1');
    expect(racine.querySelector('[data-lue] h3')?.textContent?.trim()).toBe('A');
  });
});
