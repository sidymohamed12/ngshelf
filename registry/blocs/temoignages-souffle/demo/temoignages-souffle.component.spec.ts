import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TemoignagesSouffleComponent } from '../temoignages-souffle.component';

describe('TemoignagesSouffleComponent', () => {
  let fixture: ComponentFixture<TemoignagesSouffleComponent>;
  let racine: HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(TemoignagesSouffleComponent);
    for (const [nom, valeur] of Object.entries({
      titre: 'Avis',
      avis: ['Un deux', 'Trois quatre', 'Cinq six'].map((texte) => ({
        texte,
        nom: 'N',
        role: 'R',
        image: 'a.jpg',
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
    [...racine.querySelectorAll('figure')].map((avis) => avis.dataset['etat']);

  it('emporte le témoignage quitté et boucle dans les deux sens', async () => {
    await monter();
    const [avant, apres] = [...racine.querySelectorAll('button')];
    apres?.click();
    await fixture.whenStable();
    expect(etats()).toEqual(['sorti', 'ici', 'attente']);
    avant?.click();
    await fixture.whenStable();
    avant?.click();
    await fixture.whenStable();
    expect(etats()).toEqual(['sorti', 'attente', 'ici']);
  });

  it('donne la phrase entière une seule fois aux lecteurs d’écran', async () => {
    await monter();
    const citation = racine.querySelector('blockquote');
    expect(citation?.querySelector('p')?.textContent?.trim()).toBe('Un deux');
    expect(citation?.querySelectorAll('p[aria-hidden="true"] span')).toHaveLength(2);
  });
});
