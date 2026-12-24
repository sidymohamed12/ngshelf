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
  signal,
} from '@angular/core';

export interface MesureDisque {
  readonly valeur: number;
  readonly libelle: string;
  /** Nombre affiché tel quel, par exemple avec son unité. */
  readonly texte?: string;
}

let compteur = 0;

const NOMBRES = new Intl.NumberFormat('fr-FR');

function mouvementPermis(hote: HTMLElement, animations: boolean): boolean {
  if (!animations || hote.closest('.ngs-sans-animation')) return false;
  return !hote.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
}

/**
 * Valeurs comparées par la surface de leurs disques. Mouvement coupé, réduit ou sans script : ils sont posés.
 */
@Component({
  selector: 'ngs-chiffres-disques',
  templateUrl: './chiffres-disques.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChiffresDisquesComponent {
  readonly titre = input.required<string>();
  readonly niveauTitre = input<1 | 2>(2);
  readonly texte = input('');
  readonly mesures = input.required<readonly MesureDisque[]>();
  /** false : aucun mouvement (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly id = 'ngs-chiffres-disques-' + compteur++;
  /** Diamètre de 0 à 1 : la racine carrée garde des surfaces justes. */
  protected readonly disques = computed(() => {
    const maximum = Math.max(...this.mesures().map(({ valeur }) => valeur), 1);
    const tailles = this.mesures().map(({ valeur }) => Math.sqrt(Math.max(valeur, 0) / maximum));
    const somme = tailles.reduce((total, taille) => total + taille, 0) || 1;
    return this.mesures().map((mesure, rang) => ({
      ...mesure,
      affiche: mesure.texte ?? NOMBRES.format(mesure.valeur),
      taille: tailles[rang] ?? 0,
      part: (tailles[rang] ?? 0) / somme,
    }));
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
}
