import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  effect,
  input,
  model,
  signal,
} from '@angular/core';

export interface VueDiaporama {
  readonly titre: string;
  readonly texte: string;
  readonly image: string;
  readonly action: string;
  readonly lien: string;
}

const LAMES = [0, 1, 2, 3, 4];

/**
 * Diaporama commandé par ses titres, sans défilement automatique. Mouvement coupé ou réduit : les vues se
 * remplacent d'un coup.
 */
@Component({
  selector: 'ngs-hero-diaporama',
  templateUrl: './hero-diaporama.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HeroDiaporamaComponent {
  readonly libelle = input.required<string>();
  readonly vues = input.required<readonly VueDiaporama[]>();
  readonly niveauTitre = input<1 | 2>(2);
  /** Rang de la vue, à liaison bidirectionnelle `[(actif)]`. */
  readonly actif = model(0);
  /** false : aucun mouvement (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly lames = LAMES;
  /** Rang qui joue sa sortie, et sens du dernier changement. */
  readonly #sorti = signal(-1);
  protected readonly sens = signal(1);

  constructor() {
    let avant: number | undefined;
    effect(() => {
      const ici = this.actif();
      if (avant !== undefined && avant !== ici) {
        this.sens.set(ici > avant ? 1 : -1);
        this.#sorti.set(avant);
      }
      avant = ici;
    });
  }

  protected etatDe(rang: number): 'ici' | 'sorti' | 'attente' {
    if (rang === this.actif()) return 'ici';
    return rang === this.#sorti() ? 'sorti' : 'attente';
  }
}
