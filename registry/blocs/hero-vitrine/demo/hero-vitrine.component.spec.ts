import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HeroVitrineComponent } from '../hero-vitrine.component';

describe('HeroVitrineComponent', () => {
  let fixture: ComponentFixture<HeroVitrineComponent>;
  let racine: HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(HeroVitrineComponent);
    for (const [nom, valeur] of Object.entries({
      titre: 'Sentiers',
      vues: ['A', 'B', 'C'].map((nom) => ({
        nom,
        texte: 'Texte ' + nom,
        image: 'a.jpg',
        href: '#' + nom,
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
    [...racine.querySelectorAll<HTMLElement>('div[data-etat]')]
      .slice(0, 3)
      .map((plan) => plan.dataset['etat']);
  async function choisir(rang: number): Promise<void> {
    racine.querySelectorAll('button')[rang]?.click();
    await fixture.whenStable();
  }

  it('fait sortir la vue remplacée et entrer la vue choisie', async () => {
    await monter();
    expect(etats()).toEqual(['ici', 'attente', 'attente']);
    await choisir(2);
    expect(etats()).toEqual(['sorti', 'attente', 'ici']);
    await choisir(1);
    expect(etats()).toEqual(['attente', 'ici', 'sorti']);
  });

  it('ne laisse que le lien de la vue montrée au clavier', async () => {
    await monter({ actif: 1 });
    const libres = [...racine.querySelectorAll('a')].filter((lien) => !lien.closest('[inert]'));
    expect(libres.map((lien) => lien.getAttribute('href'))).toEqual(['#B']);
  });
});
