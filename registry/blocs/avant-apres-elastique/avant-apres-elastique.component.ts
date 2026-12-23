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

export interface ImageComparee {
  readonly src: string;
  readonly alt: string;
}

let compteur = 0;

const PAS_S = 1 / 240;
const RETARD_MAX_S = 0.05;
/** Le bord rattrape la poignée sur un ressort (raideur et amorti par seconde). */
const RAIDEUR = 190;
const AMORTI = 15;
/** Points du bord : assez pour une courbe lisse. */
const POINTS = 20;
/** Largeur de la zone tirée autour du pointeur, en part de la hauteur. */
const PORTEE = 0.24;
const COURBE_MAX = 130;
const REPOS_PX = 0.2;
const REPOS_VITESSE = 3;

function mouvementPermis(hote: HTMLElement, animations: boolean): boolean {
  if (!animations || hote.closest('.ngs-sans-animation')) return false;
  return !hote.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
}

/**
 * Comparaison de deux images dont le bord est élastique : la poignée le tire là où on la tient, le reste
 * suit en retard et tremble au lâcher. Un vrai `<input type="range">` couvre l'image et porte la valeur, le
 * clavier et les lecteurs d'écran. Mouvement coupé ou réduit : un bord droit, qui suit la valeur.
 */
@Component({
  selector: 'ngs-avant-apres-elastique',
  templateUrl: './avant-apres-elastique.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AvantApresElastiqueComponent {
  readonly titre = input.required<string>();
  readonly niveauTitre = input<1 | 2>(2);
  readonly texte = input('');
  /** Image de gauche. Les deux images doivent avoir le même cadrage. */
  readonly avant = input.required<ImageComparee>();
  /** Image de droite. */
  readonly apres = input.required<ImageComparee>();
  readonly libelleAvant = input('Avant');
  readonly libelleApres = input('Après');
  /** Libellé du curseur pour les lecteurs d'écran. */
  readonly libelle = input('Part de l’image « avant »');
  /** Part visible de l'image « avant », de 0 à 100, à liaison bidirectionnelle `[(valeur)]`. */
  readonly valeur = model(50);
  /** Souplesse du bord, en pourcentage. */
  readonly elasticite = input(100, { transform: numberAttribute });
  /** false : bord droit (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly id = 'ngs-avant-apres-elastique-' + compteur++;

  private readonly cadre = viewChild.required<ElementRef<HTMLElement>>('cadre');
  private readonly dessus = viewChild.required<ElementRef<HTMLElement>>('dessus');
  private readonly fil = viewChild.required<ElementRef<SVGPathElement>>('fil');
  private readonly poignee = viewChild.required<ElementRef<HTMLElement>>('poignee');

  #largeur = 0;
  #hauteur = 0;
  /** Bord au repos (loin de la poignée), qui suit en retard. */
  #x = 0;
  #vitesse = 0;
  #y = 0.5;
  #cibleY = 0.5;
  #image = 0;
  #dernier = 0;
  #reste = 0;

  constructor() {
    const destroyRef = inject(DestroyRef);
    const demarre = signal(false);
    afterNextRender(() => {
      demarre.set(true);
      this.#mesurer();
      if (typeof ResizeObserver === 'undefined') return;
      const taille = new ResizeObserver(() => this.#mesurer());
      taille.observe(this.cadre().nativeElement);
      destroyRef.onDestroy(() => taille.disconnect());
    });
    destroyRef.onDestroy(() => {
      // Rien à annuler au rendu côté serveur, où requestAnimationFrame n'existe pas.
      if (this.#image) cancelAnimationFrame(this.#image);
    });
    effect(() => {
      this.valeur();
      this.animations();
      if (demarre()) untracked(() => this.#suivre());
    });
  }

  protected changer(evenement: Event): void {
    this.valeur.set((evenement.target as HTMLInputElement).valueAsNumber);
  }

  /** Le bord est tiré à la hauteur du pointeur. */
  protected viser(evenement: PointerEvent): void {
    const { top, height } = this.cadre().nativeElement.getBoundingClientRect();
    if (!height) return;
    this.#cibleY = Math.min(0.9, Math.max(0.1, (evenement.clientY - top) / height));
    if (evenement.buttons) this.#suivre();
  }

  #cible(): number {
    return (Math.min(100, Math.max(0, this.valeur())) / 100) * this.#largeur;
  }

  #mesurer(): void {
    const { clientWidth, clientHeight } = this.cadre().nativeElement;
    this.#largeur = clientWidth;
    this.#hauteur = clientHeight;
    this.#x = this.#cible();
    this.#vitesse = 0;
    this.#tracer();
  }

  #suivre(): void {
    if (!mouvementPermis(this.cadre().nativeElement, this.animations())) {
      this.#x = this.#cible();
      this.#vitesse = 0;
      this.#y = this.#cibleY = 0.5;
      this.#tracer();
      return;
    }
    if (this.#image) return;
    this.#dernier = 0;
    this.#image = requestAnimationFrame((t) => this.#pas(t));
  }

  #pas(t: number): void {
    this.#image = 0;
    const ecoule = this.#dernier ? Math.min((t - this.#dernier) / 1000, RETARD_MAX_S) : 1 / 60;
    this.#dernier = t;
    this.#reste += ecoule;
    const cible = this.#cible();
    while (this.#reste >= PAS_S) {
      this.#reste -= PAS_S;
      this.#vitesse += ((cible - this.#x) * RAIDEUR - this.#vitesse * AMORTI) * PAS_S;
      this.#x += this.#vitesse * PAS_S;
    }
    this.#y += (this.#cibleY - this.#y) * (1 - Math.exp(-14 * ecoule));
    const calme =
      Math.abs(cible - this.#x) < REPOS_PX &&
      Math.abs(this.#vitesse) < REPOS_VITESSE &&
      Math.abs(this.#cibleY - this.#y) < 0.002;
    if (calme) {
      this.#x = cible;
      this.#vitesse = 0;
    }
    this.#tracer();
    if (!calme) this.#image = requestAnimationFrame((suivant) => this.#pas(suivant));
  }

  #tracer(): void {
    if (!this.#largeur) return;
    const cible = this.#cible();
    const souplesse = Math.max(0, this.elasticite()) / 100;
    // Trop étiré, le bord résiste : la courbe tend vers une limite au lieu de se déchirer.
    const ecart = COURBE_MAX * Math.tanh(((cible - this.#x) * souplesse) / COURBE_MAX);
    const base = cible - ecart;
    const points = Array.from({ length: POINTS + 1 }, (_, i) => {
      const y = i / POINTS;
      const x = base + ecart * Math.exp(-(((y - this.#y) / PORTEE) ** 2));
      return { x, y: y * this.#hauteur };
    });
    const n = (valeur: number): string => valeur.toFixed(1);
    this.dessus().nativeElement.style.clipPath = `polygon(0 0, ${points.map((p) => `${n(p.x)}px ${n(p.y)}px`).join(', ')}, 0 100%)`;
    this.fil().nativeElement.setAttribute(
      'd',
      'M' + points.map((p) => `${n(p.x)} ${n(p.y)}`).join('L'),
    );
    this.poignee().nativeElement.style.transform = `translate(${n(cible)}px, ${n(this.#y * this.#hauteur)}px)`;
  }
}
