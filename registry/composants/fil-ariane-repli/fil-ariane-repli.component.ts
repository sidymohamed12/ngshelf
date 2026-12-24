import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  input,
  model,
  numberAttribute,
} from '@angular/core';

export interface NiveauAriane {
  readonly libelle: string;
  /** Adresse du niveau ; inutile pour la page en cours. */
  readonly href?: string;
}

/**
 * Fil d'Ariane dont le milieu se replie dans un bouton. Mouvement coupé ou réduit : il s'ouvre d'un coup.
 */
@Component({
  selector: 'ngs-fil-ariane-repli',
  templateUrl: './fil-ariane-repli.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FilArianeRepliComponent {
  readonly niveaux = input.required<readonly NiveauAriane[]>();
  readonly visibles = input(3, { transform: numberAttribute });
  /** Vrai quand tout le chemin est visible, à liaison bidirectionnelle `[(deplie)]`. */
  readonly deplie = model(false);
  /** false : aucun mouvement (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly repliable = computed(() => this.niveaux().length > this.visibles());
  protected readonly dernier = computed(() => this.niveaux().length - 1);

  /** Le premier niveau et la page en cours restent toujours visibles. */
  protected cache(rang: number): boolean {
    return this.repliable() && rang > 0 && rang < this.dernier();
  }
}
