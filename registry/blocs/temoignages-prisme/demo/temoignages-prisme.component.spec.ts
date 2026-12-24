import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TemoignagesPrismeComponent } from '../temoignages-prisme.component';

describe('TemoignagesPrismeComponent', () => {
  let fixture: ComponentFixture<TemoignagesPrismeComponent>;
  let racine: HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(TemoignagesPrismeComponent);
    for (const [nom, valeur] of Object.entries({
      titre: 'Avis',
      avis: ['A', 'B', 'C'].map((nom) => ({ citation: nom, nom, role: 'x', photo: 'a.jpg' })),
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

  const boutons = (): HTMLButtonElement[] => [...racine.querySelectorAll('button')];

  it('roule dans le sens choisi et s’arrête aux extrémités', async () => {
    await monter();
    const etats = (): (string | undefined)[] =>
      [...racine.querySelectorAll('figure')].map((face) => face.dataset['etat']);
    boutons()[0]?.click();
    expect(fixture.componentInstance.actif()).toBe(0);
    boutons()[1]?.click();
    await fixture.whenStable();
    expect(etats()).toEqual(['sorti', 'ici', 'attente']);
    boutons()[0]?.click();
    await fixture.whenStable();
    expect(etats()).toEqual(['ici', 'sorti', 'attente']);
    expect(racine.querySelector<HTMLElement>('section')?.style.getPropertyValue('--sens')).toBe(
      '-1',
    );
  });
});
