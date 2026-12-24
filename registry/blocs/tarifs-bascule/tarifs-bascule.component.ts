import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  input,
  model,
} from '@angular/core';

export interface FormuleBascule {
  readonly nom: string;
  /** Prix par mois, sans engagement. */
  readonly mois: number;
  /** Prix par mois, payé à l'année. */
  readonly annee: number;
  readonly points: readonly string[];
  readonly action: string;
  readonly lien: string;
  /** Formule mise en avant. */
  readonly phare?: boolean;
}

let compteur = 0;
const CHIFFRES = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

/**
 * Tarifs au mois ou à l'année. Mouvement coupé ou réduit : les prix changent d'un coup.
 */
@Component({
  selector: 'ngs-tarifs-bascule',
  templateUrl: './tarifs-bascule.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TarifsBasculeComponent {
  readonly titre = input.required<string>();
  readonly niveauTitre = input<1 | 2>(2);
  readonly texte = input('');
  readonly formules = input.required<readonly FormuleBascule[]>();
  readonly devise = input('€');
  /** Vrai pour le paiement à l'année, à liaison bidirectionnelle `[(annuel)]`. */
  readonly annuel = model(false);
  /** false : aucun mouvement (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly id = 'ngs-tarifs-bascule-' + compteur++;
  protected readonly chiffres = CHIFFRES;
  protected readonly lignes = computed(() =>
    this.formules().map((formule) => {
      const prix = this.annuel() ? formule.annee : formule.mois;
      const rangs = String(Math.max(formule.mois, formule.annee)).length;
      const texte = String(prix).padStart(rangs, ' ');
      return {
        ...formule,
        prix,
        gain: Math.max(0, formule.mois - formule.annee) * 12,
        rouleaux: [...texte].map((chiffre, rang) => ({
          cle: rangs - rang,
          chiffre: Number(chiffre),
          utile: chiffre !== ' ',
        })),
      };
    }),
  );
}
