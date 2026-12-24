import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  effect,
  input,
  model,
  signal,
} from '@angular/core';

export interface AvisPrisme {
  readonly citation: string;
  readonly nom: string;
  readonly role: string;
  readonly photo: string;
}

let compteur = 0;

/**
 * Témoignages commandés par deux boutons, sans défilement automatique. Mouvement coupé ou réduit : ils se
 * remplacent d'un coup.
 */
@Component({
  selector: 'ngs-temoignages-prisme',
  templateUrl: './temoignages-prisme.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TemoignagesPrismeComponent {
  readonly titre = input.required<string>();
  readonly niveauTitre = input<1 | 2>(2);
  readonly avis = input.required<readonly AvisPrisme[]>();
  /** Rang du témoignage, à liaison bidirectionnelle `[(actif)]`. */
  readonly actif = model(0);
  /** false : aucun mouvement (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly id = 'ngs-temoignages-prisme-' + compteur++;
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

  protected avancer(pas: number): void {
    const total = this.avis().length;
    this.actif.update((actif) => Math.min(Math.max(actif + pas, 0), total - 1));
  }
}
