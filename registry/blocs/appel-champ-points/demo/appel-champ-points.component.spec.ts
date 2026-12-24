import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AppelChampPointsComponent } from '../appel-champ-points.component';

describe('AppelChampPointsComponent', () => {
  let fixture: ComponentFixture<AppelChampPointsComponent>;
  let racine: HTMLElement;

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(AppelChampPointsComponent);
    for (const [nom, valeur] of Object.entries({
      titre: 'Samedi',
      action: { libelle: 'Venir', href: '#venir' },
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
  let arcs: number[][];

  beforeEach(() => {
    rappels = [];
    arcs = [];
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((rappel) => rappels.push(rappel));
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(300);
    vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(200);
    const contexte = {
      setTransform: vi.fn(),
      clearRect: () => (arcs = []),
      beginPath: vi.fn(),
      moveTo: vi.fn(),
      arc: (x: number, y: number) => arcs.push([x, y]),
      fill: vi.fn(),
    };
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(contexte as never);
  });
  function jouer(): number {
    let images = 0;
    while (rappels.length && images++ < 900) {
      const enCours = rappels;
      rappels = [];
      for (const rappel of enCours) rappel(images * 16);
    }
    return images;
  }
  const envoyer = (type: string): boolean | undefined =>
    racine
      .querySelector('section')
      ?.dispatchEvent(new MouseEvent(type, { clientX: 150, clientY: 100 }));

  it('écarte les points du pointeur, puis les laisse revenir et s’arrête', async () => {
    await monter({ ecart: 20 });
    const repos = arcs;
    const proche = repos.findIndex(([x = 0, y = 0]) => Math.hypot(x - 170, y - 100) < 11);
    envoyer('pointermove');
    expect(jouer()).toBeLessThan(900);
    expect((arcs[proche]?.[0] ?? 0) - (repos[proche]?.[0] ?? 0)).toBeGreaterThan(8);
    envoyer('pointerleave');
    expect(jouer()).toBeLessThan(900);
    expect(Math.abs((arcs[proche]?.[0] ?? 0) - (repos[proche]?.[0] ?? 0))).toBeLessThan(1);
  });

  it('lance une onde au clic, qui finit par s’éteindre', async () => {
    await monter();
    envoyer('pointerdown');
    const images = jouer();
    expect(images).toBeGreaterThan(15);
    expect(images).toBeLessThan(900);
  });

  it('reste immobile quand les animations sont coupées', async () => {
    await monter({ animations: false });
    const repos = arcs;
    expect(repos.length).toBeGreaterThan(0);
    envoyer('pointermove');
    envoyer('pointerdown');
    jouer();
    expect(arcs).toEqual(repos);
  });
});
