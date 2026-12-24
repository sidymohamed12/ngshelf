import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AvatarsRessortComponent } from '../avatars-ressort.component';

describe('AvatarsRessortComponent', () => {
  let fixture: ComponentFixture<AvatarsRessortComponent>;
  let racine: HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(AvatarsRessortComponent);
    for (const [nom, valeur] of Object.entries({
      libelle: 'Équipe',
      personnes: ['A', 'B', 'C', 'D', 'E'].map((nom) => ({ nom, image: nom + '.jpg' })),
      visibles: 3,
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
  const decalages = (): string[] =>
    [...racine.querySelectorAll('li')].map((place) => place.style.getPropertyValue('--decalage'));

  it('écarte les voisins, de moins en moins loin', async () => {
    await monter({ visibles: 5, ecart: 12 });
    boutons()[1]?.dispatchEvent(new Event('focus'));
    await fixture.whenStable();
    expect(decalages()).toEqual(['-12px', '0px', '12px', '8px', '4px']);
    boutons()[1]?.dispatchEvent(new Event('blur'));
    await fixture.whenStable();
    expect(new Set(decalages())).toEqual(new Set(['0px']));
  });

  it('déplie le reste du groupe', async () => {
    await monter();
    expect(boutons()).toHaveLength(4);
    expect(boutons()[3]?.getAttribute('aria-label')).toBe('Montrer 2 de plus');
    boutons()[3]?.click();
    await fixture.whenStable();
    expect(boutons().map((bouton) => bouton.getAttribute('aria-label'))).toEqual([
      'A',
      'B',
      'C',
      'D',
      'E',
    ]);
  });

  it('émet le rang de l’avatar cliqué', async () => {
    await monter();
    const choix: number[] = [];
    fixture.componentInstance.choisie.subscribe((rang) => choix.push(rang));
    boutons()[2]?.click();
    expect(choix).toEqual([2]);
  });
});
