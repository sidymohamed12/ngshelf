import {
  ChangeDetectionStrategy,
  Component,
  DOCUMENT,
  DestroyRef,
  ElementRef,
  afterNextRender,
  booleanAttribute,
  effect,
  inject,
  input,
  numberAttribute,
  signal,
  viewChild,
  viewChildren,
} from '@angular/core';

export interface CarteDistribuee {
  readonly nom: string;
  readonly texte: string;
  /** Illustration décorative. */
  readonly image?: string;
}

let compteur = 0;

const REPOS = 0.5;

/** Part du chemin restant parcourue à chaque image : la molette devient fluide. */
const LISSAGE = 0.16;
/** Écart sous lequel la scène est arrivée : le calcul s'arrête. */
const ARRET = 0.0004;

function mouvementPermis(hote: HTMLElement, animations: boolean): boolean {
  if (!animations || hote.closest('.ngs-sans-animation')) return false;
  return !hote.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
}

function borner(valeur: number): number {
  return Math.min(Math.max(valeur, 0), 1);
}

/**
 * Avantages distribués depuis un paquet de cartes, puis ramassés. Au centre de la section, la grille est
 * complète. Mouvement coupé ou réduit : la grille est posée telle quelle.
 */
@Component({
  selector: 'ngs-fonctionnalites-distribution',
  templateUrl: './fonctionnalites-distribution.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FonctionnalitesDistributionComponent {
  readonly titre = input.required<string>();
  readonly niveauTitre = input<1 | 2>(2);
  readonly cartes = input.required<readonly CarteDistribuee[]>();
  /** Longueur de la section, en hauteurs d'écran : plus elle est grande, plus la scène est lente. */
  readonly longueur = input(3.5, { transform: numberAttribute });
  /** false : aucun mouvement (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly id = 'ngs-fonctionnalites-distribution-' + compteur++;
  /** Mouvement coupé ou réduit : la section est posée à plat, sans scène épinglée. */
  protected readonly fige = signal(false);

  readonly #hote = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly #fenetre = inject(DOCUMENT).defaultView;
  #image = 0;
  #avancement = -1;

  constructor() {
    const pret = signal(false);
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const suivre = (): void => this.#suivre();
      const ajuster = (): void => {
        this.#mesurer();
        this.#suivre();
      };
      // En capture : la scène suit aussi un conteneur défilant, pas seulement la page.
      this.#fenetre?.addEventListener('scroll', suivre, { capture: true, passive: true });
      this.#fenetre?.addEventListener('resize', ajuster, { passive: true });
      const observateur =
        typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(ajuster);
      observateur?.observe(this.#hote);
      destroyRef.onDestroy(() => {
        observateur?.disconnect();
        this.#fenetre?.removeEventListener('scroll', suivre, { capture: true });
        this.#fenetre?.removeEventListener('resize', ajuster);
        if (this.#image) this.#fenetre?.cancelAnimationFrame(this.#image);
      });
      ajuster();
      pret.set(true);
    });
    effect(() => {
      const animations = this.animations();
      if (!pret()) return;
      this.fige.set(!mouvementPermis(this.#hote, animations));
      this.#suivre();
    });
  }

  #suivre(): void {
    this.#image ||= this.#fenetre?.requestAnimationFrame(() => this.#avancer()) ?? 0;
  }

  /** Pose `--p`, l'avancement de 0 à 1 dans la section ; tout le reste est du CSS. */
  #avancer(): void {
    this.#image = 0;
    const { top, height } = this.#hote.getBoundingClientRect();
    const course = height - (this.#fenetre?.innerHeight ?? 0);
    const cible = this.fige() || course <= 0 ? REPOS : borner(-top / course);
    const reste = cible - this.#avancement;
    const arrive = this.#avancement < 0 || this.fige() || Math.abs(reste) < ARRET;
    this.#avancement = arrive ? cible : this.#avancement + reste * LISSAGE;
    this.#hote.style.setProperty('--p', this.#avancement.toFixed(4));
    if (!arrive) this.#suivre();
  }

  private readonly places = viewChildren<ElementRef<HTMLElement>>('place');
  private readonly grille = viewChild.required<ElementRef<HTMLElement>>('grille');

  /** Trajet de chaque carte entre le paquet, au centre de la grille, et sa place. */
  #mesurer(): void {
    const table = this.grille().nativeElement;
    for (const { nativeElement: place } of this.places()) {
      const x = table.clientWidth / 2 - place.offsetLeft - place.offsetWidth / 2;
      const y = table.clientHeight / 2 - place.offsetTop - place.offsetHeight / 2;
      place.style.setProperty('--x', `${Math.round(x)}px`);
      place.style.setProperty('--y', `${Math.round(y)}px`);
    }
  }
}
