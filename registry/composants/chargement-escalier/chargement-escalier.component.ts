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
  viewChild,
} from '@angular/core';

const MARCHES = [0, 1, 2, 3, 4, 5];
/** Hauteur d'une marche et rebond de la bille, en rem. */
const MARCHE_REM = 0.75;
const REBOND_REM = 2.25;

function mouvementPermis(hote: HTMLElement, animations: boolean): boolean {
  if (!animations || hote.closest('.ngs-sans-animation')) return false;
  return !hote.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
}

/**
 * Attente sans durée connue. Tout s'arrête hors de l'écran. Mouvement coupé ou réduit : l'escalier reste
 * immobile, le texte suffit.
 */
@Component({
  selector: 'ngs-chargement-escalier',
  templateUrl: './chargement-escalier.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChargementEscalierComponent {
  readonly libelle = input.required<string>();
  readonly libelleFini = input('C’est prêt');
  readonly fini = input(false, { transform: booleanAttribute });
  readonly vitesse = input(620, { transform: numberAttribute });
  /** false : aucun mouvement (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly marches = MARCHES;
  readonly #hote = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly escalier = viewChild.required<ElementRef<HTMLElement>>('escalier');
  private readonly bille = viewChild.required<ElementRef<HTMLElement>>('bille');

  constructor() {
    const pret = signal(false);
    const visible = signal(true);
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      pret.set(true);
      if (typeof IntersectionObserver === 'undefined') return;
      const observateur = new IntersectionObserver((entrees) =>
        visible.set(entrees.at(-1)?.isIntersecting ?? true),
      );
      observateur.observe(this.#hote);
      destroyRef.onDestroy(() => observateur.disconnect());
    });
    effect((nettoyer) => {
      const joue = pret() && visible() && !this.fini();
      const duree = Math.max(this.vitesse(), 100);
      if (!joue || !mouvementPermis(this.#hote, this.animations())) return;
      const mouvements = this.#grimper(duree);
      nettoyer(() => mouvements.forEach((mouvement) => mouvement?.cancel()));
    });
  }

  /** L'escalier recule d'une marche pendant que la bille en monte une : elle semble grimper sans fin. */
  #grimper(duree: number): (Animation | undefined)[] {
    const options = { duration: duree, iterations: Infinity };
    const recul = this.escalier().nativeElement.animate?.(
      [
        { transform: 'none' },
        { transform: `translate(calc(-100% / ${MARCHES.length}), ${MARCHE_REM}rem)` },
      ],
      options,
    );
    const bond = this.bille().nativeElement.animate?.(
      [
        { transform: 'translateY(0) scale(1.18, 0.8)', easing: 'cubic-bezier(0.2, 0.7, 0.4, 1)' },
        {
          transform: `translateY(-${REBOND_REM}rem) scale(0.94, 1.08)`,
          offset: 0.45,
          easing: 'cubic-bezier(0.6, 0, 0.8, 0.4)',
        },
        { transform: 'translateY(0) scale(1.18, 0.8)' },
      ],
      options,
    );
    return [recul, bond];
  }
}
