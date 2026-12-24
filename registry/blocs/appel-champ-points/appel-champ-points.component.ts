import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  booleanAttribute,
  effect,
  inject,
  input,
  numberAttribute,
  signal,
  untracked,
  viewChild,
} from '@angular/core';

export interface ActionChamp {
  readonly libelle: string;
  readonly href: string;
}

let compteur = 0;

const RETARD_MAX_S = 0.034;
const RAIDEUR = 120;
const AMORTI = 11;
const REPOS = 0.12;
const POINT_PX = 1.5;
const FUITE = 5200;
const VITESSE_ONDE = 900;
const LARGEUR_ONDE = 90;
const FORCE_ONDE = 3400;
const DENSITE_MAX = 2;
/** Au-delà, l'écart grandit : l'image par seconde passe avant le nombre de points. */
const POINTS_MAX = 2600;
const ECART_MIN = 12;

interface Onde {
  readonly x: number;
  readonly y: number;
  rayon: number;
}

function mouvementPermis(hote: HTMLElement, animations: boolean): boolean {
  if (!animations || hote.closest('.ngs-sans-animation')) return false;
  return !hote.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
}

/**
 * Appel à l'action sur un champ de points qui fuient le pointeur. Une onde part du clic, et une seule à
 * l'arrivée à l'écran. Le canvas est décoratif ; le calcul s'arrête dès que les points sont revenus. Mouvement
 * coupé ou réduit : le champ reste immobile.
 */
@Component({
  selector: 'ngs-appel-champ-points',
  templateUrl: './appel-champ-points.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppelChampPointsComponent {
  readonly titre = input.required<string>();
  readonly niveauTitre = input<1 | 2>(2);
  readonly texte = input('');
  readonly action = input.required<ActionChamp>();
  /** Écart entre deux points, en pixels. */
  readonly ecart = input(28, { transform: numberAttribute });
  /** Distance à laquelle les points fuient le pointeur, en pixels. */
  readonly rayon = input(150, { transform: numberAttribute });
  /** false : aucun mouvement (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly id = 'ngs-appel-champ-points-' + compteur++;

  private readonly toile = viewChild.required<ElementRef<HTMLCanvasElement>>('toile');
  #largeur = 0;
  #hauteur = 0;
  /** Par point : place de repos, décalage, vitesse. */
  #points = new Float32Array(0);
  #ondes: Onde[] = [];
  #pointeur: { x: number; y: number } | null = null;
  #image = 0;
  #dernier = 0;

  constructor() {
    const destroyRef = inject(DestroyRef);
    const demarre = signal(false);
    afterNextRender(() => {
      const toile = this.toile().nativeElement;
      if (typeof ResizeObserver === 'function') {
        const taille = new ResizeObserver(() => this.#mesurer());
        taille.observe(toile);
        destroyRef.onDestroy(() => taille.disconnect());
      }
      if (typeof IntersectionObserver === 'function') {
        const vue = new IntersectionObserver(
          (entrees) => {
            if (!entrees.some((entree) => entree.isIntersecting)) return;
            vue.disconnect();
            this.#lancer(this.#largeur * 0.5, this.#hauteur);
          },
          { threshold: 0.4 },
        );
        vue.observe(toile);
        destroyRef.onDestroy(() => vue.disconnect());
      }
      demarre.set(true);
    });
    destroyRef.onDestroy(() => {
      // Rien à annuler au rendu côté serveur, où requestAnimationFrame n'existe pas.
      if (this.#image) cancelAnimationFrame(this.#image);
    });
    effect(() => {
      this.ecart();
      this.animations();
      if (demarre()) untracked(() => this.#mesurer());
    });
  }

  protected viser(evenement: PointerEvent): void {
    this.#pointeur = this.#situer(evenement);
    this.#demander();
  }

  protected quitter(): void {
    this.#pointeur = null;
    this.#demander();
  }

  protected frapper(evenement: PointerEvent): void {
    const { x, y } = this.#situer(evenement);
    this.#lancer(x, y);
  }

  /** La couleur du thème a changé : le champ se repeint. */
  protected repeindre(): void {
    if (!this.#image) this.#dessiner();
  }

  #situer(evenement: PointerEvent): { x: number; y: number } {
    const { left, top } = this.toile().nativeElement.getBoundingClientRect();
    return { x: evenement.clientX - left, y: evenement.clientY - top };
  }

  #lancer(x: number, y: number): void {
    this.#ondes.push({ x, y, rayon: 0 });
    this.#demander();
  }

  #mesurer(): void {
    const toile = this.toile().nativeElement;
    this.#largeur = toile.clientWidth;
    this.#hauteur = toile.clientHeight;
    const densite = Math.min(DENSITE_MAX, toile.ownerDocument.defaultView?.devicePixelRatio ?? 1);
    toile.width = Math.round(this.#largeur * densite);
    toile.height = Math.round(this.#hauteur * densite);
    toile.getContext('2d')?.setTransform(densite, 0, 0, densite, 0, 0);
    const surface = this.#largeur * this.#hauteur;
    const pas = Math.max(ECART_MIN, this.ecart(), Math.sqrt(surface / POINTS_MAX));
    const colonnes = Math.floor(this.#largeur / pas) + 1;
    const rangees = Math.floor(this.#hauteur / pas) + 1;
    const [x0, y0] = [
      (this.#largeur - (colonnes - 1) * pas) / 2,
      (this.#hauteur - (rangees - 1) * pas) / 2,
    ];
    this.#points = new Float32Array(colonnes * rangees * 6);
    for (let i = 0; i < colonnes * rangees; i++) {
      this.#points[i * 6] = x0 + (i % colonnes) * pas;
      this.#points[i * 6 + 1] = y0 + Math.floor(i / colonnes) * pas;
    }
    this.#dessiner();
  }

  #demander(): void {
    if (this.#image) return;
    if (!mouvementPermis(this.toile().nativeElement, this.animations())) {
      this.#ondes = [];
      return;
    }
    this.#dernier = 0;
    this.#image = requestAnimationFrame((t) => this.#pas(t));
  }

  #pas(t: number): void {
    this.#image = 0;
    const dt = this.#dernier ? Math.min((t - this.#dernier) / 1000, RETARD_MAX_S) : 1 / 60;
    this.#dernier = t;
    const portee = Math.hypot(this.#largeur, this.#hauteur) + LARGEUR_ONDE;
    for (const onde of this.#ondes) onde.rayon += VITESSE_ONDE * dt;
    this.#ondes = this.#ondes.filter((onde) => onde.rayon < portee);
    const agite = this.#avancer(dt);
    this.#dessiner();
    if (agite || this.#ondes.length) {
      this.#image = requestAnimationFrame((suivant) => this.#pas(suivant));
    }
  }

  /** Avance chaque point ; rend vrai tant que l'un d'eux bouge. */
  #avancer(dt: number): boolean {
    const p = this.#points;
    let agite = false;
    for (let i = 0; i < p.length; i += 6) {
      const [x = 0, y = 0, dx = 0, dy = 0, vx = 0, vy = 0] = p.subarray(i, i + 6);
      const [fx, fy] = this.#pousser(x + dx, y + dy);
      const [rx, ry] = [fx - dx * RAIDEUR, fy - dy * RAIDEUR];
      const nvx = vx + (rx - vx * AMORTI) * dt;
      const nvy = vy + (ry - vy * AMORTI) * dt;
      p[i + 2] = dx + nvx * dt;
      p[i + 3] = dy + nvy * dt;
      p[i + 4] = nvx;
      p[i + 5] = nvy;
      // Relâchés ensemble, les points s'arrêtent ensemble au bout de leur course : la force compte aussi.
      const reste = (Math.abs(rx) + Math.abs(ry)) / RAIDEUR;
      if (reste + (Math.abs(nvx) + Math.abs(nvy)) / 10 > REPOS) agite = true;
    }
    return agite;
  }

  /** Force reçue en un point : le pointeur repousse, les ondes soulèvent. */
  #pousser(x: number, y: number): [number, number] {
    let [fx, fy] = [0, 0];
    if (this.#pointeur) {
      const [ex, ey] = [x - this.#pointeur.x, y - this.#pointeur.y];
      const distance = Math.hypot(ex, ey) || 1;
      const force = Math.max(0, 1 - distance / Math.max(1, this.rayon())) * FUITE;
      fx += (ex / distance) * force;
      fy += (ey / distance) * force;
    }
    for (const onde of this.#ondes) {
      const [ex, ey] = [x - onde.x, y - onde.y];
      const distance = Math.hypot(ex, ey) || 1;
      const force = Math.max(0, 1 - Math.abs(distance - onde.rayon) / LARGEUR_ONDE) * FORCE_ONDE;
      fx += (ex / distance) * force;
      fy += (ey / distance) * force;
    }
    return [fx, fy];
  }

  #dessiner(): void {
    const toile = this.toile().nativeElement;
    const contexte = toile.getContext('2d');
    if (!contexte) return;
    contexte.clearRect(0, 0, this.#largeur, this.#hauteur);
    contexte.fillStyle = getComputedStyle(toile).color;
    contexte.beginPath();
    const p = this.#points;
    for (let i = 0; i < p.length; i += 6) {
      const [x = 0, y = 0, dx = 0, dy = 0] = p.subarray(i, i + 4);
      const rayon = POINT_PX + Math.min(3, Math.hypot(dx, dy) * 0.11);
      contexte.moveTo(x + dx + rayon, y + dy);
      contexte.arc(x + dx, y + dy, rayon, 0, Math.PI * 2);
    }
    contexte.fill();
  }
}
