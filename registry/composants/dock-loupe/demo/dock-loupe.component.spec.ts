import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { DockLoupeComponent } from '../dock-loupe.component';

const COTE = 50;
const ELEMENTS = ['Accueil', 'Messages', 'Agenda', 'Photos', 'Notes'].map((libelle) => ({
  libelle,
  trace: 'M4 5h16',
}));

describe('DockLoupeComponent', () => {
  let fixture: ComponentFixture<DockLoupeComponent>;
  let racine: HTMLElement;
  let rappels: FrameRequestCallback[];
  let horloge: number;
  let place: number;

  beforeEach(() => {
    rappels = [];
    horloge = 0;
    place = 600;
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((rappel) => rappels.push(rappel));
    vi.spyOn(HTMLElement.prototype, 'offsetLeft', 'get').mockImplementation(function (
      this: HTMLElement,
    ) {
      return [...(this.parentElement?.children ?? [])].indexOf(this) * COTE;
    });
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(function (
      this: HTMLElement,
    ) {
      return 'tuile' in this.dataset ? COTE : COTE * ELEMENTS.length;
    });
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(() => place);
  });
  afterEach(() => vi.restoreAllMocks());

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(DockLoupeComponent);
    for (const [nom, valeur] of Object.entries({ elements: ELEMENTS, ...entrees })) {
      fixture.componentRef.setInput(nom, valeur);
    }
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
  const barre = (): HTMLElement => racine.querySelector('ul')?.parentElement as HTMLElement;
  const tuiles = (): { x: number; largeur: number }[] =>
    [...racine.querySelectorAll<HTMLElement>('[data-tuile]')].map((tuile, i) => {
      const [, x, k] = /translateX\((-?[\d.]+)px\) scale\(([\d.]+)\)/.exec(
        tuile.style.transform,
      ) ?? [0, 0, 1];
      return { x: i * COTE + Number(x), largeur: COTE * Number(k) };
    });

  it('agrandit la tuile visée, la garde sous le pointeur et pousse ses voisines', async () => {
    await monter({ grossissement: 200 });
    barre().dispatchEvent(new MouseEvent('pointermove', { clientX: 125 }));
    avancer(200);
    const t = tuiles();
    expect(t[2]?.largeur).toBeCloseTo(100, 0);
    expect((t[2]?.x ?? 0) + 50).toBeCloseTo(125, 0);
    for (let i = 1; i < t.length; i++) {
      expect(t[i]?.x).toBeCloseTo((t[i - 1]?.x ?? 0) + (t[i - 1]?.largeur ?? 0), 0);
    }
    expect(rappels).toHaveLength(0);
    barre().dispatchEvent(new MouseEvent('pointerleave'));
    avancer(200);
    expect(tuiles().every((tuile) => tuile.largeur === COTE)).toBe(true);
    expect(rappels).toHaveLength(0);
  });

  it('ne déborde pas de sa place', async () => {
    place = 280;
    await monter({ grossissement: 250 });
    for (const clientX of [2, 125, 248]) {
      barre().dispatchEvent(new MouseEvent('pointermove', { clientX }));
      avancer(200);
      const t = tuiles();
      expect(Math.max(...t.map((tuile) => tuile.largeur))).toBeGreaterThan(COTE * 1.3);
      const fin = t[4] ?? { x: 0, largeur: 0 };
      expect(t[0]?.x).toBeGreaterThanOrEqual(-15.1);
      expect(fin.x + fin.largeur).toBeLessThanOrEqual(265.1);
    }
  });

  it('marque la tuile choisie et rend un lien quand une route est donnée', async () => {
    await monter({ elements: [...ELEMENTS, { libelle: 'Aide', trace: 'M4 5', route: '/aide' }] });
    racine.querySelectorAll('button')[3]?.click();
    await fixture.whenStable();
    expect(fixture.componentInstance.actif()).toBe(3);
    expect(racine.querySelector('[aria-current="page"]')?.textContent).toContain('Photos');
    expect(racine.querySelector('a')?.getAttribute('href')).toBe('/aide');
  });

  it('reste immobile quand les animations sont coupées', async () => {
    await monter({ animations: false });
    barre().dispatchEvent(new MouseEvent('pointermove', { clientX: 125 }));
    avancer(20);
    expect(racine.querySelector<HTMLElement>('[data-tuile]')?.style.transform).toBe('');
  });
});
