import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterNextRender,
  booleanAttribute,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';

export interface AtoutDomino {
  readonly titre: string;
  readonly texte: string;
  /** Photo de fond, décorative. */
  readonly image?: string;
}

let compteur = 0;

function mouvementPermis(hote: HTMLElement, animations: boolean): boolean {
  if (!animations || hote.closest('.ngs-sans-animation')) return false;
  return !hote.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
}

/**
 * Mosaïque d'atouts qui se pose tuile par tuile. Mouvement coupé, réduit ou sans script : tout est en place.
 */
@Component({
  selector: 'ngs-fonctionnalites-dominos',
  templateUrl: './fonctionnalites-dominos.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FonctionnalitesDominosComponent {
  readonly titre = input.required<string>();
  readonly niveauTitre = input<1 | 2>(2);
  readonly texte = input('');
  readonly atouts = input.required<readonly AtoutDomino[]>();
  /** false : aucun mouvement (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly id = 'ngs-fonctionnalites-dominos-' + compteur++;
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
}
