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
  model,
  numberAttribute,
  signal,
  untracked,
  viewChild,
} from '@angular/core';

export type MetalPellicule = 'argent' | 'or' | 'theme';

interface Copeau {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  tour: number;
  taille: number;
  teinte: string;
}

/** Trait déjà gratté, en parts de la carte : il se rejoue quand la carte change de taille. */
type Trait = readonly [x0: number, y0: number, x1: number, y1: number];

const METAUX: Readonly<Record<'argent' | 'or', { teintes: readonly string[]; encre: string }>> = {
  argent: { teintes: ['#c3c7cd', '#eef0f3', '#a7acb4', '#dfe2e6', '#b4b9c1'], encre: '#33363c' },
  or: { teintes: ['#c9992f', '#f2d88a', '#b5841f', '#e9c462', '#bd8d2a'], encre: '#3a2800' },
};
/** Quadrillage qui mesure la part grattée, sans relire les pixels. */
const COLONNES = 28;
const LIGNES = 14;
const LARGEUR_TRAIT = 46;
const COPEAUX_MAX = 220;
const PESANTEUR = 1100;
const RETARD_MAX_S = 0.05;
const DENSITE_MAX = 2;

function mouvementPermis(hote: HTMLElement, animations: boolean): boolean {
  if (!animations || hote.closest('.ngs-sans-animation')) return false;
  return !hote.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
}

/**
 * Carte à gratter : une pellicule métallisée cache le contenu projeté. Assez grattée, le reste s'enlève.
 * Un bouton fait la même chose au clavier et pour les lecteurs d'écran, à qui le contenu reste caché
 * jusque-là. Ce qui est caché reste lisible dans le code de la page : un vrai lot se vérifie côté serveur.
 * Mouvement coupé ou réduit : on gratte toujours, sans copeaux ni rebond.
 */
@Component({
  selector: 'ngs-carte-gratter',
  templateUrl: './carte-gratter.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CarteGratterComponent {
  /** Texte imprimé sur la pellicule. */
  readonly consigne = input('Grattez ici');
  readonly libelleBouton = input('Découvrir sans gratter');
  /** Teinte de la pellicule ; `theme` : la couleur d'action. */
  readonly metal = input<MetalPellicule>('argent');
  /** Part à gratter avant que le reste s'enlève, en pourcentage. */
  readonly seuil = input(55, { transform: numberAttribute });
  /** Vrai une fois découverte ; remettez-le à faux pour une pellicule neuve. Liaison `[(grattee)]`. */
  readonly grattee = model(false);
  /** false : ni copeaux ni rebond (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly peinte = signal(false);

  private readonly carte = viewChild.required<ElementRef<HTMLElement>>('carte');
  private readonly contenu = viewChild.required<ElementRef<HTMLElement>>('contenu');
  private readonly pellicule = viewChild.required<ElementRef<HTMLCanvasElement>>('pellicule');
  private readonly copeaux = viewChild.required<ElementRef<HTMLCanvasElement>>('copeaux');

  readonly #cases = new Set<number>();
  #traits: Trait[] = [];
  #chutes: Copeau[] = [];
  #teintes: readonly string[] = METAUX.argent.teintes;
  #tenue = false;
  #point: { x: number; y: number } | null = null;
  #largeur = 0;
  #hauteur = 0;
  #image = 0;
  #dernier = 0;

  constructor() {
    const destroyRef = inject(DestroyRef);
    const demarre = signal(false);
    afterNextRender(() => {
      demarre.set(true);
      if (typeof ResizeObserver === 'undefined') return;
      const taille = new ResizeObserver(() => {
        const { offsetWidth, offsetHeight } = this.carte().nativeElement;
        if (offsetWidth !== this.#largeur || offsetHeight !== this.#hauteur) this.#peindre();
      });
      taille.observe(this.carte().nativeElement);
      destroyRef.onDestroy(() => taille.disconnect());
    });
    destroyRef.onDestroy(() => {
      // Rien à annuler au rendu côté serveur, où requestAnimationFrame n'existe pas.
      if (this.#image) cancelAnimationFrame(this.#image);
    });
    let etaitGrattee = this.grattee();
    effect(() => {
      const grattee = this.grattee();
      this.metal();
      this.consigne();
      if (!demarre()) return;
      untracked(() => {
        if (etaitGrattee && !grattee) {
          this.#traits = [];
          this.#cases.clear();
        }
        etaitGrattee = grattee;
        if (!grattee) this.#peindre();
      });
    });
  }

  protected commencer(evenement: PointerEvent): void {
    if (evenement.button !== 0 || this.grattee()) return;
    this.#tenue = true;
    this.#point = null;
    this.gratter(evenement);
  }

  protected gratter(evenement: PointerEvent): void {
    if (!this.#tenue || this.grattee()) return;
    const cadre = this.carte().nativeElement.getBoundingClientRect();
    if (!cadre.width || !cadre.height) return;
    const x = (evenement.clientX - cadre.left) / cadre.width;
    const y = (evenement.clientY - cadre.top) / cadre.height;
    const depuis = this.#point ?? { x, y };
    this.#point = { x, y };
    const trait: Trait = [depuis.x, depuis.y, x, y];
    this.#traits.push(trait);
    this.#effacer(trait);
    this.#compter(trait);
    this.#detacher(x * cadre.width, y * cadre.height, evenement.movementX || 0);
    if (this.#cases.size / (COLONNES * LIGNES) >= Math.min(1, this.seuil() / 100)) this.#oter();
  }

  protected finir(): void {
    this.#tenue = false;
    this.#point = null;
  }

  protected decouvrir(): void {
    if (this.grattee()) return;
    this.#oter();
    // Le bouton disparaît : le focus passe à ce qu'il découvre.
    const contenu = this.contenu().nativeElement;
    contenu.removeAttribute('inert');
    contenu.focus({ preventScroll: true });
  }

  #permis(): boolean {
    return mouvementPermis(this.carte().nativeElement, this.animations());
  }

  /** Enlève ce qui reste : chaque case encore couverte part en copeaux. */
  #oter(): void {
    this.finir();
    if (this.#permis()) {
      const { offsetWidth: largeur, offsetHeight: hauteur } = this.carte().nativeElement;
      for (let i = 0; i < COLONNES * LIGNES; i++) {
        if (this.#cases.has(i) || i % 2) continue;
        const x = (((i % COLONNES) + 0.5) / COLONNES) * largeur;
        const y = ((Math.floor(i / COLONNES) + 0.5) / LIGNES) * hauteur;
        this.#ajouter(x, y, (x - largeur / 2) * 1.6, -180 - Math.random() * 260, 9);
      }
      this.#rebondir();
    }
    this.grattee.set(true);
  }

  #rebondir(): void {
    const pellicule = this.pellicule().nativeElement;
    const contenu = this.contenu().nativeElement;
    if (typeof contenu.animate !== 'function') return;
    pellicule.animate({ opacity: [1, 0] }, { duration: 260, easing: 'ease-out' });
    contenu.animate(
      { transform: ['scale(.9)', 'scale(1.05)', 'scale(.99)', 'none'] },
      { duration: 620, easing: 'ease-out' },
    );
  }

  #compter([x0, y0, x1, y1]: Trait): void {
    const { offsetWidth: largeur, offsetHeight: hauteur } = this.carte().nativeElement;
    const rayon = LARGEUR_TRAIT / 2;
    const dx = (x1 - x0) * largeur;
    const dy = (y1 - y0) * hauteur;
    const longueur2 = dx * dx + dy * dy;
    for (let i = 0; i < COLONNES * LIGNES; i++) {
      const x = (((i % COLONNES) + 0.5) / COLONNES - x0) * largeur;
      const y = ((Math.floor(i / COLONNES) + 0.5) / LIGNES - y0) * hauteur;
      const t = longueur2 ? Math.min(1, Math.max(0, (x * dx + y * dy) / longueur2)) : 0;
      if (Math.hypot(x - t * dx, y - t * dy) <= rayon) this.#cases.add(i);
    }
  }

  /** Règle la toile sur sa taille affichée ; `null` sans canvas (tests, vieux navigateurs). */
  #toile(canvas: HTMLCanvasElement): CanvasRenderingContext2D | null {
    const contexte = canvas.getContext('2d');
    if (!contexte) return null;
    const densite = Math.min(DENSITE_MAX, window.devicePixelRatio || 1);
    canvas.width = Math.round(canvas.offsetWidth * densite);
    canvas.height = Math.round(canvas.offsetHeight * densite);
    contexte.setTransform(densite, 0, 0, densite, 0, 0);
    return contexte;
  }

  #peindre(): void {
    const carte = this.carte().nativeElement;
    this.#largeur = carte.offsetWidth;
    this.#hauteur = carte.offsetHeight;
    const contexte = this.#toile(this.pellicule().nativeElement);
    if (!contexte || !this.#largeur) return;
    const [l, h] = [this.#largeur, this.#hauteur];
    const styles = getComputedStyle(carte);
    const metal = this.metal();
    const action = styles.getPropertyValue('--ngs-color-action').trim() || '#0b0b0c';
    const surAction = styles.getPropertyValue('--ngs-color-on-action').trim() || '#ffffff';
    const { teintes, encre } =
      metal === 'theme' ? { teintes: [action], encre: surAction } : METAUX[metal];
    this.#teintes = teintes;
    const fond = contexte.createLinearGradient(0, 0, l, h);
    teintes.forEach((teinte, i) => fond.addColorStop(i / Math.max(1, teintes.length - 1), teinte));
    contexte.fillStyle = fond;
    contexte.fillRect(0, 0, l, h);
    this.#guillocher(contexte, encre, l, h);
    const taille = Math.min(30, l / 11);
    contexte.font = `650 ${taille}px ${styles.fontFamily}`;
    contexte.textAlign = 'center';
    contexte.textBaseline = 'middle';
    // Un cartouche uni sous le texte : les ondes ne le traversent pas.
    const texte = this.consigne();
    const demi = contexte.measureText(texte).width / 2 + taille * 0.9;
    contexte.fillStyle = teintes[1] ?? action;
    contexte.beginPath();
    contexte.roundRect(l / 2 - demi, h / 2 - taille * 1.1, demi * 2, taille * 2.2, taille * 1.1);
    contexte.fill();
    contexte.fillStyle = encre;
    contexte.fillText(texte, l / 2, h / 2, l * 0.8);
    for (const trait of this.#traits) this.#effacer(trait, contexte);
    this.peinte.set(true);
  }

  /** Ondes croisées, comme sur un billet. */
  #guillocher(contexte: CanvasRenderingContext2D, encre: string, l: number, h: number): void {
    contexte.strokeStyle = encre;
    contexte.lineWidth = 0.7;
    contexte.globalAlpha = 0.24;
    for (let n = -4; n < h / 7 + 4; n++) {
      contexte.beginPath();
      for (let x = 0; x <= l; x += 6) {
        const y = n * 7 + Math.sin(x / 34 + n * 0.32) * 11 + Math.sin(x / 13 - n * 0.2) * 3;
        if (x === 0) contexte.moveTo(x, y);
        else contexte.lineTo(x, y);
      }
      contexte.stroke();
    }
    contexte.globalAlpha = 1;
  }

  #effacer(
    [x0, y0, x1, y1]: Trait,
    contexte = this.pellicule().nativeElement.getContext('2d'),
  ): void {
    if (!contexte) return;
    const [l, h] = [this.#largeur, this.#hauteur];
    contexte.globalCompositeOperation = 'destination-out';
    contexte.lineCap = 'round';
    // Trois passes décalées : le bord reste irrégulier, comme sous une pièce.
    for (const [ecart, largeur] of [
      [0, 1],
      [-0.3, 0.62],
      [0.34, 0.54],
    ] as const) {
      const d = ecart * LARGEUR_TRAIT;
      contexte.lineWidth = LARGEUR_TRAIT * largeur;
      contexte.beginPath();
      contexte.moveTo(x0 * l + d, y0 * h - d);
      contexte.lineTo(x1 * l + d + 0.01, y1 * h - d);
      contexte.stroke();
    }
    contexte.globalCompositeOperation = 'source-over';
  }

  #detacher(x: number, y: number, elan: number): void {
    if (!this.#permis()) return;
    for (let i = 0; i < 3; i++) {
      const cote = (Math.random() - 0.5) * LARGEUR_TRAIT;
      this.#ajouter(x + cote, y + cote * 0.4, elan * 9 + cote * 5, -60 - Math.random() * 130, 5);
    }
  }

  #ajouter(x: number, y: number, vx: number, vy: number, taille: number): void {
    if (this.#chutes.length >= COPEAUX_MAX) return;
    const teinte = this.#teintes[Math.floor(Math.random() * this.#teintes.length)] ?? '#a7acb4';
    this.#chutes.push({
      x,
      y,
      vx,
      vy,
      angle: Math.random() * Math.PI,
      tour: (Math.random() - 0.5) * 16,
      taille: taille * (0.5 + Math.random() * 0.7),
      teinte,
    });
    if (this.#image) return;
    const contexte = this.#toile(this.copeaux().nativeElement);
    if (!contexte) {
      this.#chutes = [];
      return;
    }
    this.#dernier = 0;
    this.#image = requestAnimationFrame((t) => this.#tomber(contexte, t));
  }

  #tomber(contexte: CanvasRenderingContext2D, t: number): void {
    const ecoule = this.#dernier ? Math.min((t - this.#dernier) / 1000, RETARD_MAX_S) : 0;
    this.#dernier = t;
    const { offsetWidth: largeur, offsetHeight: hauteur } = this.copeaux().nativeElement;
    contexte.clearRect(0, 0, largeur, hauteur);
    this.#chutes = this.#chutes.filter((c) => c.y < hauteur + c.taille);
    for (const copeau of this.#chutes) {
      copeau.vy += PESANTEUR * ecoule;
      copeau.vx *= 1 - 1.4 * ecoule;
      copeau.x += copeau.vx * ecoule;
      copeau.y += copeau.vy * ecoule;
      copeau.angle += copeau.tour * ecoule;
      contexte.save();
      contexte.translate(copeau.x, copeau.y);
      contexte.rotate(copeau.angle);
      // Le copeau se retourne en tombant : sa hauteur s'aplatit puis revient.
      contexte.scale(1, Math.cos(copeau.angle * 1.7));
      contexte.globalAlpha = Math.min(1, Math.max(0, (hauteur - copeau.y) / 60));
      contexte.fillStyle = copeau.teinte;
      contexte.fillRect(-copeau.taille / 2, -copeau.taille / 3, copeau.taille, copeau.taille / 1.5);
      contexte.restore();
    }
    this.#image = this.#chutes.length
      ? requestAnimationFrame((suivant) => this.#tomber(contexte, suivant))
      : 0;
  }
}
