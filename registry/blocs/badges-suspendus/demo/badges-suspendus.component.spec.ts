import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BadgeSuspendu, BadgesSuspendusComponent } from '../badges-suspendus.component';

/** IntersectionObserver commandé par le test : `entrer` fait entrer la section dans l'écran. */
let entrer: () => void;
class ObservateurFactice {
  readonly #cibles = new Set<Element>();
  constructor(rappel: IntersectionObserverCallback) {
    entrer = () =>
      rappel(
        [...this.#cibles].map(
          (target) => ({ target, isIntersecting: true }) as unknown as IntersectionObserverEntry,
        ),
        this as unknown as IntersectionObserver,
      );
  }
  readonly observe = (cible: Element): void => void this.#cibles.add(cible);
  readonly unobserve = (cible: Element): void => void this.#cibles.delete(cible);
  readonly disconnect = (): void => this.#cibles.clear();
}
class TailleFactice {
  readonly observe = vi.fn();
  readonly unobserve = vi.fn();
  readonly disconnect = vi.fn();
}

const badge = (nom: string, sujet: string): BadgeSuspendu => ({
  nom,
  sujet,
  role: 'Rôle',
  texte: `À propos de ${sujet}`,
  motif: ['#.@', '.#.'],
});
const BADGES = [badge('Awa Sy', 'Tests'), badge('Omar Ba', 'Données'), badge('Khady Fall', 'Web')];

describe('BadgesSuspendusComponent', () => {
  let fixture: ComponentFixture<BadgesSuspendusComponent>;
  let racine: HTMLElement;
  /** Images d'animation jouées à la main sur une horloge du test. */
  let rappels: Map<number, FrameRequestCallback>;
  let horloge: number;

  beforeEach(() => {
    rappels = new Map();
    horloge = 0;
    let numero = 0;
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((rappel) => {
      rappels.set(++numero, rappel);
      return numero;
    });
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation((id) => void rappels.delete(id));
    vi.stubGlobal('IntersectionObserver', ObservateurFactice);
    vi.stubGlobal('ResizeObserver', TailleFactice);
    vi.stubGlobal('scrollBy', vi.fn());
    // jsdom ne sait pas ouvrir une fenêtre modale.
    HTMLDialogElement.prototype.showModal = function (): void {
      this.open = true;
    };
    HTMLDialogElement.prototype.close = function (): void {
      this.open = false;
      this.dispatchEvent(new Event('close'));
    };
  });
  afterEach(() => {
    racine.remove();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  function avancer(images: number): void {
    for (let i = 0; i < images; i++) {
      horloge += 16;
      const enCours = [...rappels.values()];
      rappels.clear();
      for (const rappel of enCours) rappel(horloge);
    }
  }

  async function monter(entrees: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(BadgesSuspendusComponent);
    const toutes = { titre: 'Intervenants', evenement: 'Rencontres', badges: BADGES, ...entrees };
    for (const [nom, valeur] of Object.entries(toutes)) fixture.componentRef.setInput(nom, valeur);
    racine = fixture.nativeElement as HTMLElement;
    document.body.append(racine);
    await fixture.whenStable();
  }

  const cartes = (): HTMLButtonElement[] => [
    ...racine.querySelectorAll<HTMLButtonElement>('li button'),
  ];
  const dialogue = (): HTMLDialogElement => racine.querySelector('dialog') as HTMLDialogElement;
  const sujet = (): string | undefined => dialogue().querySelector('h2')?.textContent?.trim();
  const commande = (nom: string): HTMLButtonElement | null =>
    dialogue().querySelector(`button[aria-label="${nom}"]`);
  const angle = (rang: number): number =>
    Number(/rotate\((-?[\d.]+)/.exec(cartes()[rang]?.parentElement?.style.transform ?? '')?.[1]);
  const pointeur = (type: string, x: number, y: number): MouseEvent =>
    Object.assign(new MouseEvent(type, { clientX: x, clientY: y, bubbles: true }), {
      pointerId: 1,
      pointerType: 'mouse',
    });

  it('nomme la section par son titre, h2 par défaut et h1 sur demande', async () => {
    await monter();
    const titre = racine.querySelector('h2');
    expect(racine.querySelector('section')?.getAttribute('aria-labelledby')).toBe(titre?.id);
    fixture.componentRef.setInput('niveauTitre', 1);
    await fixture.whenStable();
    expect(racine.querySelector('h1')?.textContent).toContain('Intervenants');
  });

  it('dessine le motif : un point par # et un point vif par @', async () => {
    await monter();
    expect(cartes()[0]?.querySelectorAll('circle')).toHaveLength(3);
    expect(cartes()[0]?.querySelectorAll('circle[data-vif]')).toHaveLength(1);
    expect(cartes()[0]?.querySelector('svg')?.getAttribute('viewBox')).toBe('-0.5 -0.5 3 2');
  });

  it('montre la photo à la place du motif sur demande, et l’autre image quand elle manque', async () => {
    const badges = [
      { ...badge('Awa Sy', 'Tests'), photo: 'awa.webp' },
      badge('Omar Ba', 'Données'),
      { ...badge('Khady Fall', 'Web'), motif: undefined, photo: 'khady.webp' },
    ];
    await monter({ badges });
    const images = (): (string | null | undefined)[] =>
      cartes().map((carte) => carte.querySelector('img')?.getAttribute('src'));
    expect(images()).toEqual([undefined, undefined, 'khady.webp']);
    fixture.componentRef.setInput('visuel', 'photo');
    await fixture.whenStable();
    expect(images()).toEqual(['awa.webp', undefined, 'khady.webp']);
    expect(cartes()[1]?.querySelectorAll('circle')).toHaveLength(3);
    cartes()[0]?.click();
    await fixture.whenStable();
    expect(dialogue().querySelectorAll('img')).toHaveLength(2);
  });

  it('ouvre la fiche au clic, bloque la page, puis rend le focus au badge', async () => {
    await monter();
    cartes()[1]?.click();
    await fixture.whenStable();
    expect(dialogue().open).toBe(true);
    expect(sujet()).toBe('Données');
    expect(document.activeElement?.textContent).toContain('Fermer');
    expect(fixture.componentInstance.ouvert()).toBe(1);
    expect(document.documentElement.style.overflow).toBe('hidden');
    dialogue().dispatchEvent(new Event('cancel', { cancelable: true }));
    await vi.waitFor(() => expect(dialogue().open).toBe(false));
    await vi.waitFor(() => expect(document.activeElement).toBe(cartes()[1]));
    expect(document.documentElement.style.overflow).toBe('');
    expect(fixture.componentInstance.ouvert()).toBe(-1);
  });

  it('passe au suivant et au précédent, en boucle, aux boutons et aux flèches', async () => {
    await monter({ ouvert: 2 });
    expect(sujet()).toBe('Web');
    commande('Badge suivant')?.click();
    await vi.waitFor(() => expect(sujet()).toBe('Tests'));
    dialogue().dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft' }));
    await vi.waitFor(() => expect(sujet()).toBe('Web'));
    expect(dialogue().querySelector('[aria-live]')?.textContent).toContain('3 sur 3, Khady Fall');
  });

  it('suit le modèle : un rang hors de la liste ferme la fiche', async () => {
    await monter({ ouvert: 0 });
    expect(dialogue().open).toBe(true);
    fixture.componentRef.setInput('ouvert', 9);
    await vi.waitFor(() => expect(dialogue().open).toBe(false));
  });

  it('lance le badge : vers la gauche le suivant, un petit geste le laisse en place', async () => {
    await monter({ ouvert: 0 });
    const grande = dialogue().querySelector('[style*="rotate"] > div') as HTMLElement;
    grande.dispatchEvent(pointeur('pointerdown', 0, 400));
    grande.dispatchEvent(pointeur('pointermove', -5, 400));
    avancer(30);
    grande.dispatchEvent(pointeur('pointerup', -5, 400));
    expect(fixture.componentInstance.ouvert()).toBe(0);
    grande.dispatchEvent(pointeur('pointerdown', 0, 400));
    grande.dispatchEvent(pointeur('pointermove', -400, 400));
    avancer(30);
    grande.dispatchEvent(pointeur('pointerup', -400, 400));
    expect(fixture.componentInstance.ouvert()).toBe(1);
    await vi.waitFor(() => expect(sujet()).toBe('Données'));
  });

  it('se balance quand le pointeur le pousse, puis s’arrête tout seul', async () => {
    await monter();
    avancer(1);
    cartes()[0]?.dispatchEvent(
      Object.assign(new MouseEvent('pointermove', { movementX: 60 }), { pointerType: 'mouse' }),
    );
    avancer(6);
    expect(angle(0)).toBeLessThan(-0.5);
    expect(angle(1)).toBe(0);
    avancer(1500);
    expect(angle(0)).toBe(0);
    expect(rappels.size).toBe(0);
  });

  it('attend l’entrée dans l’écran, puis lâche les badges', async () => {
    await monter();
    expect(racine.querySelector('[data-attend]')).not.toBeNull();
    avancer(1);
    entrer();
    await fixture.whenStable();
    expect(racine.querySelector('[data-attend]')).toBeNull();
    avancer(6);
    expect(angle(0)).not.toBe(0);
  });

  it('épingle la section selon le pilotage', async () => {
    await monter();
    const epinglee = (): boolean => racine.querySelector('[data-epingle]') !== null;
    expect(epinglee()).toBe(true);
    fixture.componentRef.setInput('pilotage', 'libre');
    await fixture.whenStable();
    expect(epinglee()).toBe(false);
  });

  it('reste immobile et ouvre quand même la fiche, animations coupées', async () => {
    await monter({ animations: false });
    expect(racine.querySelector('[data-epingle], [data-attend]')).toBeNull();
    cartes()[2]?.click();
    await fixture.whenStable();
    expect(sujet()).toBe('Web');
    expect(rappels.size).toBe(0);
  });

  it('rend le défilement à la page s’il est détruit ouvert', async () => {
    await monter({ ouvert: 0 });
    fixture.destroy();
    expect(document.documentElement.style.overflow).toBe('');
  });
});
