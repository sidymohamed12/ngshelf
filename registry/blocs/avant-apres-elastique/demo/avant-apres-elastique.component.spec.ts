import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AvantApresElastiqueComponent } from '../avant-apres-elastique.component';

describe('AvantApresElastiqueComponent', () => {
  let fixture: ComponentFixture<AvantApresElastiqueComponent>;
  let racine: HTMLElement;
  let rappels: FrameRequestCallback[];
  let horloge: number;

  beforeEach(() => {
    rappels = [];
    horloge = 0;
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((rappel) => rappels.push(rappel));
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(1000);
    vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(500);
  });
  afterEach(() => vi.restoreAllMocks());

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(AvantApresElastiqueComponent);
    const toutes = {
      titre: 'Comparer',
      avant: { src: 'a.jpg', alt: 'Avant' },
      apres: { src: 'b.jpg', alt: 'Après' },
      ...entrees,
    };
    for (const [nom, valeur] of Object.entries(toutes)) fixture.componentRef.setInput(nom, valeur);
    racine = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  }
  function avancer(images: number): void {
    for (let i = 0; i < images; i++) {
      horloge += 16;
      const enCours = rappels;
      rappels = [];
      for (const rappel of enCours) rappel(horloge);
    }
  }
  /** Abscisses du bord, de haut en bas. */
  const bord = (): number[] =>
    [...(racine.querySelector('path')?.getAttribute('d') ?? '').matchAll(/([\d.-]+) [\d.-]+/g)].map(
      (m) => Number(m[1]),
    );
  async function regler(valeur: string): Promise<void> {
    const champ = racine.querySelector('input') as HTMLInputElement;
    champ.value = valeur;
    champ.dispatchEvent(new Event('input'));
    await fixture.whenStable();
  }

  it('porte la valeur dans un vrai curseur', async () => {
    await monter({ libelleAvant: 'Reçu' });
    await regler('30');
    expect(fixture.componentInstance.valeur()).toBe(30);
    expect(racine.querySelector('input')?.getAttribute('aria-valuetext')).toBe('Reçu 30 %');
  });

  it('tire le bord à la poignée pendant que le reste suit, puis le redresse', async () => {
    await monter();
    avancer(300);
    await regler('80');
    avancer(3);
    const courbe = bord();
    expect(courbe[10]).toBeCloseTo(800, 0);
    expect(courbe[0]).toBeLessThan(740);
    avancer(500);
    expect(bord().every((x) => x === 800)).toBe(true);
  });

  it('garde un bord droit quand les animations sont coupées', async () => {
    await monter({ animations: false });
    await regler('20');
    expect(bord().every((x) => x === 200)).toBe(true);
  });
});
