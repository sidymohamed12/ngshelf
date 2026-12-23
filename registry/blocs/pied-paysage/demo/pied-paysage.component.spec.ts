import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PiedPaysageComponent } from '../pied-paysage.component';

describe('PiedPaysageComponent', () => {
  let fixture: ComponentFixture<PiedPaysageComponent>;
  let racine: HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(PiedPaysageComponent);
    for (const [nom, valeur] of Object.entries({ marque: 'Refuge', ...entrees })) {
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
  let haut: number;

  beforeEach(() => {
    rappels = [];
    haut = 700;
    vi.stubGlobal('innerHeight', 800);
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((rappel) => rappels.push(rappel));
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(
      () => new DOMRect(0, haut, 1000, 400),
    );
  });
  afterEach(() => vi.unstubAllGlobals());
  function jouer(): number {
    let images = 0;
    while (rappels.length && images++ < 600) {
      const enCours = rappels;
      rappels = [];
      for (const rappel of enCours) rappel(images * 16);
    }
    return images;
  }
  const lire = (nom: string): number =>
    Number((racine.firstElementChild as HTMLElement).style.getPropertyValue(nom));

  it('met le paysage en place à mesure qu’il entre, puis s’arrête', async () => {
    await monter();
    expect(jouer()).toBeLessThan(600);
    expect(lire('--recul')).toBe(0.75);
    haut = 400;
    document.dispatchEvent(new Event('scroll'));
    expect(jouer()).toBeLessThan(600);
    expect(lire('--recul')).toBe(0);
  });

  it('décale les plans avec le pointeur, et revient quand il sort', async () => {
    await monter();
    const pied = racine.firstElementChild as HTMLElement;
    pied.dispatchEvent(new MouseEvent('pointermove', { clientX: 1000 }));
    jouer();
    expect(lire('--vue')).toBe(1);
    pied.dispatchEvent(new MouseEvent('pointerleave'));
    jouer();
    expect(lire('--vue')).toBe(0);
  });

  it('reste en place quand les animations sont coupées', async () => {
    await monter({ animations: false });
    jouer();
    expect(lire('--recul')).toBe(0);
  });
});
