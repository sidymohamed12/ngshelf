import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterNextRender,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  model,
  signal,
} from '@angular/core';

export interface PhotoSouple {
  readonly src: string;
  readonly alt: string;
  readonly legende: string;
}

let compteur = 0;

const COLONNES = 3;
/** Parts d'une ligne ou d'une colonne ouverte, et des autres. */
const OUVERTE = 2.6;
const SERREE = 0.7;

function mouvementPermis(hote: HTMLElement, animations: boolean): boolean {
  if (!animations || hote.closest('.ngs-sans-animation')) return false;
  return !hote.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
}

/**
 * Photos au survol, au focus ou au toucher. Mouvement coupé ou réduit : la grille change d'un coup.
 */
@Component({
  selector: 'ngs-galerie-grille-souple',
  templateUrl: './galerie-grille-souple.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GalerieGrilleSoupleComponent {
  readonly titre = input.required<string>();
  readonly niveauTitre = input<1 | 2>(2);
  readonly texte = input('');
  readonly photos = input.required<readonly PhotoSouple[]>();
  /** Rang de la photo ouverte, -1 si aucune, à liaison bidirectionnelle `[(actif)]`. */
  readonly actif = model(-1);
  /** false : aucun mouvement (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly id = 'ngs-galerie-grille-souple-' + compteur++;
  protected readonly parts = computed(() => {
    const actif = this.actif();
    const lignes = Math.ceil(this.photos().length / COLONNES);
    return {
      colonnes: this.#partager(COLONNES, actif < 0 ? -1 : actif % COLONNES),
      lignes: this.#partager(lignes, actif < 0 ? -1 : Math.floor(actif / COLONNES)),
    };
  });
  /** Hors de l'écran : la scène est repliée, prête à rejouer son entrée. */
  protected readonly cache = signal(false);
  readonly #hote = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  constructor() {
    const pret = signal(false);
    afterNextRender(() => pret.set(true));
    effect((nettoyer) => {
      const joue = pret() && mouvementPermis(this.#hote, this.animations());
      if (!joue || typeof IntersectionObserver === 'undefined') return this.cache.set(false);
      const observateur = new IntersectionObserver(
        (entrees) => this.cache.set(!entrees.at(-1)?.isIntersecting),
        // Le bloc joue quand il atteint la moitié centrale de l'écran, pas dès que son bord dépasse.
        { root: this.#hote.ownerDocument, rootMargin: '-25% 0px' },
      );
      observateur.observe(this.#hote);
      nettoyer(() => observateur.disconnect());
    });
  }

  protected survoler(evenement: PointerEvent, rang: number): void {
    if (evenement.pointerType !== 'touch') this.actif.set(rang);
  }

  protected viser(evenement: Event, rang: number): void {
    if ((evenement.target as HTMLElement).matches(':focus-visible')) this.actif.set(rang);
  }

  #partager(nombre: number, ouverte: number): string {
    const parts = Array.from({ length: nombre }, (_, rang) => {
      if (ouverte < 0) return 1;
      return rang === ouverte ? OUVERTE : SERREE;
    });
    return parts.map((part) => `minmax(0, ${part}fr)`).join(' ');
  }
}
