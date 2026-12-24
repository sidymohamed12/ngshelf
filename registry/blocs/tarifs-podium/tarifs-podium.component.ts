import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterNextRender,
  booleanAttribute,
  effect,
  inject,
  input,
  model,
  signal,
} from '@angular/core';

export interface FormulePodium {
  readonly nom: string;
  readonly prix: string;
  readonly detail: string;
  readonly action: string;
  readonly lien: string;
}

let compteur = 0;

function mouvementPermis(hote: HTMLElement, animations: boolean): boolean {
  if (!animations || hote.closest('.ngs-sans-animation')) return false;
  return !hote.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
}

/**
 * Formules en marches de podium ; sur petit écran, elles se suivent. Mouvement coupé, réduit ou sans script :
 * tout est en place.
 */
@Component({
  selector: 'ngs-tarifs-podium',
  templateUrl: './tarifs-podium.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TarifsPodiumComponent {
  readonly titre = input.required<string>();
  readonly niveauTitre = input<1 | 2>(2);
  readonly texte = input('');
  readonly formules = input.required<readonly FormulePodium[]>();
  /** Rang de la formule montée, à liaison bidirectionnelle `[(choisie)]`. */
  readonly choisie = model(1);
  /** false : aucun mouvement (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly id = 'ngs-tarifs-podium-' + compteur++;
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
