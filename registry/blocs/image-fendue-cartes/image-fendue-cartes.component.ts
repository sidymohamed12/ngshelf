import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  numberAttribute,
  signal,
  untracked,
  viewChild,
} from '@angular/core';

let compteur = 0;

const SEUIL_ARRET = 0.0005;
const PRECISION = 10_000;
const LISSAGE_MIN = 0.01;
/** Cadence de référence du lissage : 60 images par seconde. */
const IMAGES_PAR_SECONDE = 60;
/** Au-delà, les panneaux deviennent trop étroits pour être lus. */
const CARTES_MAX = 4;

function borner(valeur: number, min: number, max: number): number {
  return Math.min(Math.max(valeur, min), max);
}

function mouvementPermis(hote: HTMLElement, animations: boolean): boolean {
  if (!animations || hote.closest('.ngs-sans-animation')) return false;
  return !hote.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
}

export interface CarteFendue {
  /** Petit repère en haut de la carte. */
  readonly etiquette?: string;
  readonly titre: string;
  readonly texte: string;
}

/**
 * Image fendue en cartes : une grande photo se fend en deux à quatre panneaux qui s'écartent, puis chacun
 * se retourne en 3D, l'un après l'autre, et montre au dos une fonctionnalité. La section fait `longueur`
 * hauteurs d'écran, son contenu reste épinglé. Tout est du CSS lu dans `--ngs-p` (progression de 0 à 1) que
 * le composant mesure dans le défilement et lisse. Sous 44 rem, l'image se fend en bandes horizontales.
 * Mouvement coupé ou réduit : ni défilement épinglé ni rotation, les cartes sont montrées tout de suite.
 */
@Component({
  selector: 'ngs-image-fendue-cartes',
  templateUrl: './image-fendue-cartes.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ImageFendueCartesComponent {
  readonly titre = input.required<string>();
  readonly niveauTitre = input<1 | 2>(2);
  /** Phrase d'introduction, à côté du titre ; vide pour la masquer. */
  readonly texte = input('');
  /** Adresse de la photo fendue ; un format paysage large convient le mieux. */
  readonly image = input.required<string>();
  /** Texte alternatif de la photo ; vide si elle est décorative. */
  readonly alt = input('');
  /** Deux à quatre cartes : une par panneau, dans l'ordre. */
  readonly cartes = input.required<readonly CarteFendue[]>();
  /** Écart entre les panneaux une fois la photo fendue, en pixels. */
  readonly ecart = input(20, { transform: numberAttribute });
  /** Inclinaison des cartes de côté, en degrés. */
  readonly inclinaison = input(4, { transform: numberAttribute });
  /** Longueur du défilement de la section, en hauteurs d'écran. */
  readonly longueur = input(4, { transform: numberAttribute });
  /** Lissage de la progression (0,01 : quasi instantané). */
  readonly lissage = input(0.12, { transform: numberAttribute });
  /** `defilement` : la progression suit le défilement ; `manuel` : elle vaut `progression` (aperçu, capture, démonstration). */
  readonly pilotage = input<'defilement' | 'manuel'>('defilement');
  /** Progression de 0 à 1 quand le pilotage est manuel. */
  readonly progression = input(0, { transform: numberAttribute });
  /** false : cartes montrées tout de suite, sans épinglage (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly id = 'ngs-image-fendue-cartes-' + compteur++;
  protected readonly panneaux = computed(() => {
    const cartes = this.cartes().slice(0, CARTES_MAX);
    return cartes.map((carte, i) => ({ ...carte, centre: i - (cartes.length - 1) / 2 }));
  });
  /** Une section épinglée n'a besoin de sa longueur que si le défilement la pilote. */
  protected readonly hauteurs = computed(() =>
    this.pilotage() === 'manuel' || this.fige() ? 1 : this.longueur(),
  );

  private readonly racine = viewChild.required<ElementRef<HTMLElement>>('racine');
  private readonly scene = viewChild.required<ElementRef<HTMLElement>>('scene');
  private readonly fige = signal(false);
  readonly #hote = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly #destroyRef = inject(DestroyRef);

  #image = 0;
  #courante = 0;
  #cible = 0;
  #nettoyer: (() => void) | null = null;
  readonly #demarre = signal(false);

  constructor() {
    afterNextRender(() => {
      this.#demarre.set(true);
      this.#destroyRef.onDestroy(() => this.#nettoyer?.());
    });
    effect(() => {
      this.pilotage();
      this.progression();
      this.animations();
      if (this.#demarre()) untracked(() => this.#installer());
    });
  }

  #installer(): void {
    this.#nettoyer?.();
    const fenetre = this.#hote.nativeElement.ownerDocument.defaultView;
    if (!fenetre) return;
    if (this.pilotage() === 'manuel') {
      this.fige.set(false);
      this.#poser(borner(this.progression(), 0, 1));
      return;
    }
    const permis = mouvementPermis(this.#hote.nativeElement, this.animations());
    this.fige.set(!permis);
    if (!permis) {
      this.#poser(1);
      return;
    }
    const surDefilement = (): void => {
      this.#cible = this.#lire();
      this.#lancer();
    };
    const surTaille = (): void => {
      this.#cible = this.#courante = this.#lire();
      this.#poser(this.#courante);
    };
    surTaille();
    fenetre.addEventListener('scroll', surDefilement, { passive: true });
    fenetre.addEventListener('resize', surTaille, { passive: true });
    this.#nettoyer = () => {
      if (this.#image) fenetre.cancelAnimationFrame(this.#image);
      this.#image = 0;
      fenetre.removeEventListener('scroll', surDefilement);
      fenetre.removeEventListener('resize', surTaille);
      this.#nettoyer = null;
    };
  }

  /** Progression de 0 à 1 : la part de la course épinglée déjà parcourue. */
  #lire(): number {
    const rect = this.racine().nativeElement.getBoundingClientRect();
    const course = Math.max(1, rect.height - this.scene().nativeElement.clientHeight);
    return borner(-rect.top / course, 0, 1);
  }

  #lancer(): void {
    const fenetre = this.#hote.nativeElement.ownerDocument.defaultView;
    if (this.#image || !fenetre) return;
    this.#image = fenetre.requestAnimationFrame(() => this.#pas());
  }

  #pas(): void {
    this.#image = 0;
    const k = 1 - Math.exp(-1 / (IMAGES_PAR_SECONDE * Math.max(this.lissage(), LISSAGE_MIN)));
    this.#courante += (this.#cible - this.#courante) * k;
    const arrive = Math.abs(this.#cible - this.#courante) < SEUIL_ARRET;
    if (arrive) this.#courante = this.#cible;
    this.#poser(this.#courante);
    if (!arrive) this.#lancer();
  }

  #poser(valeur: number): void {
    const racine = this.racine().nativeElement;
    racine.style.setProperty('--ngs-p', String(Math.round(valeur * PRECISION) / PRECISION));
  }
}
