import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterNextRender,
  booleanAttribute,
  effect,
  input,
  model,
  signal,
  untracked,
  viewChild,
  viewChildren,
} from '@angular/core';

const DUREE_MS = 380;
const SAUT_MIN_PX = 34;
const SAUT_PAR_PIXEL = 0.16;
const SAUT_MAX_PX = 74;

function mouvementPermis(hote: HTMLElement, animations: boolean): boolean {
  if (!animations || hote.closest('.ngs-sans-animation')) return false;
  return !hote.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
}

/**
 * Fil d'étapes dont une bille saute jusqu'à l'étape en cours. La liste dit l'étape courante aux lecteurs
 * d'écran, et les étapes déjà faites sont des boutons pour y revenir. Sous 30 rem, seul le nom de l'étape en
 * cours est affiché. Mouvement coupé ou réduit : la bille change de place sans sauter.
 */
@Component({
  selector: 'ngs-etapes-bille',
  templateUrl: './etapes-bille.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EtapesBilleComponent {
  /** Nom de la liste pour les lecteurs d'écran. */
  readonly libelle = input.required<string>();
  /** Nom de chaque étape, trois à six. */
  readonly etapes = input.required<readonly string[]>();
  /** Rang de l'étape en cours, à liaison bidirectionnelle `[(actuelle)]`. */
  readonly actuelle = model(0);
  /** Vrai : un clic revient à une étape déjà faite. */
  readonly navigable = input(true, { transform: booleanAttribute });
  /** false : aucun mouvement (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  private readonly bille = viewChild.required<ElementRef<HTMLElement>>('bille');
  private readonly bornes = viewChildren<ElementRef<HTMLElement>>('borne');
  #precedente = -1;

  constructor() {
    const demarre = signal(false);
    afterNextRender(() => demarre.set(true));
    effect(() => {
      const actuelle = this.actuelle();
      if (!demarre()) return;
      untracked(() => this.#sauter(this.#precedente, actuelle));
      this.#precedente = actuelle;
    });
  }

  #sauter(depart: number, arrivee: number): void {
    const bille = this.bille().nativeElement;
    const balle = bille.firstElementChild;
    if (depart < 0 || depart === arrivee || !balle || typeof bille.animate !== 'function') return;
    if (!mouvementPermis(bille, this.animations())) return;
    const pas = (bille.parentElement?.offsetWidth ?? 0) / this.etapes().length;
    const recul = (depart - arrivee) * pas;
    const saut = Math.min(SAUT_MAX_PX, SAUT_MIN_PX + Math.abs(recul) * SAUT_PAR_PIXEL);
    const duree = DUREE_MS + saut * 2;
    // L'horizontale est régulière, la verticale suit la pesanteur : ensemble, un arc.
    bille.animate(
      { transform: [`translateX(${recul}px)`, 'none'] },
      { duration: duree, easing: 'linear' },
    );
    balle.animate(
      [
        { transform: 'scale(1.25, .7)', easing: 'cubic-bezier(.1, .7, .4, 1)' },
        {
          transform: `translateY(${-saut}px) scale(.94, 1.06)`,
          offset: 0.5,
          easing: 'cubic-bezier(.6, 0, .9, .3)',
        },
        { transform: 'none' },
      ],
      { duration: duree },
    );
    this.bornes()[arrivee]?.nativeElement.animate(
      [
        { transform: 'none' },
        { transform: 'translateY(5px) scale(1.24, .72)', offset: 0.3 },
        { transform: 'translateY(-3px) scale(.92, 1.1)', offset: 0.62 },
        { transform: 'none' },
      ],
      { duration: 460, delay: duree - 20, easing: 'ease-out' },
    );
  }
}
