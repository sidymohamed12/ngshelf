import { ComponentFixture, TestBed } from '@angular/core/testing';
import { GaleriePolaroidsComponent } from '../galerie-polaroids.component';

describe('GaleriePolaroidsComponent', () => {
  let fixture: ComponentFixture<GaleriePolaroidsComponent>;
  let racine: HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(GaleriePolaroidsComponent);
    for (const [nom, valeur] of Object.entries({
      titre: 'Voyage',
      photos: ['a', 'b', 'c', 'd'].map((n) => ({ image: n + '.jpg', description: n, legende: n })),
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

  let rappels: FrameRequestCallback[];

  beforeEach(() => {
    rappels = [];
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((rappel) => rappels.push(rappel));
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(1000);
    vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(600);
  });
  let horloge = 0;
  function jouer(): number {
    let images = 0;
    while (rappels.length && images++ < 1500) {
      const enCours = rappels;
      rappels = [];
      horloge += 16;
      for (const rappel of enCours) rappel(horloge);
    }
    return images;
  }
  const tirages = (): HTMLElement[] => [...racine.querySelectorAll('li')];
  const places = (): string[] => tirages().map((tirage) => tirage.style.translate);
  const bouton = (): HTMLButtonElement | null => racine.querySelector('button');

  it('éparpille les tirages, puis les range par le bouton', async () => {
    await monter();
    expect(jouer()).toBeLessThan(1500);
    expect(new Set(places()).size).toBe(4);
    bouton()?.click();
    await fixture.whenStable();
    expect(jouer()).toBeLessThan(1500);
    expect(new Set(places())).toEqual(new Set(['0px']));
    expect(bouton()?.textContent?.trim()).toBe('Tout remettre en vrac');
  });

  it('suit le pointeur, puis glisse après le lâcher', async () => {
    await monter({ rangees: true });
    jouer();
    const tirage = tirages()[1] as HTMLElement;
    const envoyer = (type: string, x: number): boolean =>
      tirage.dispatchEvent(new MouseEvent(type, { clientX: x, clientY: 0 }));
    envoyer('pointerdown', 0);
    envoyer('pointermove', 40);
    expect(Number.parseFloat(tirage.style.translate)).toBe(40);
    envoyer('pointerup', 40);
    expect(jouer()).toBeLessThan(1500);
    expect(Number.parseFloat(tirage.style.translate)).toBeGreaterThan(60);
  });

  it('laisse la planche rangée quand les animations sont coupées', async () => {
    await monter({ animations: false });
    expect(new Set(places())).toEqual(new Set(['0px']));
    expect(bouton()).toBeNull();
  });
});
