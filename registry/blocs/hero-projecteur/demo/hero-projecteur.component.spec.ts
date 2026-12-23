import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HeroProjecteurComponent } from '../hero-projecteur.component';

describe('HeroProjecteurComponent', () => {
  let fixture: ComponentFixture<HeroProjecteurComponent>;
  let racine: HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(HeroProjecteurComponent);
    for (const [nom, valeur] of Object.entries({
      titre: 'Phare',
      image: 'phare.jpg',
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
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(
      new DOMRect(0, 0, 1000, 500),
    );
  });
  function jouer(): number {
    let images = 0;
    while (rappels.length && images++ < 1500) {
      const enCours = rappels;
      rappels = [];
      for (const rappel of enCours) rappel(images * 16);
    }
    return images;
  }
  const lire = (nom: string): number =>
    Number.parseFloat((racine.firstElementChild as HTMLElement).style.getPropertyValue(nom));

  it('balaie la photo, se pose, puis suit le pointeur', async () => {
    await monter();
    expect(jouer()).toBeLessThan(1500);
    expect(lire('--x')).toBeCloseTo(71, -1);
    expect(lire('--r')).toBeCloseTo(21, 0);
    racine.firstElementChild?.dispatchEvent(
      new MouseEvent('pointermove', { clientX: 250, clientY: 100 }),
    );
    expect(jouer()).toBeLessThan(1500);
    expect(lire('--x')).toBeCloseTo(25, 0);
    expect(lire('--y')).toBeCloseTo(20, 0);
  });

  it('éclaire toute la photo par son bouton', async () => {
    await monter();
    racine.querySelector('button')?.click();
    await fixture.whenStable();
    jouer();
    expect(lire('--r')).toBeGreaterThan(150);
    expect(racine.querySelector('button')?.textContent?.trim()).toBe('Éteindre la lumière');
  });

  it('éclaire tout, sans faisceau ni bouton, quand les animations sont coupées', async () => {
    await monter({ animations: false });
    expect(racine.querySelector('[data-faisceau]')).toBeNull();
    expect(racine.querySelector('button')).toBeNull();
  });
});
