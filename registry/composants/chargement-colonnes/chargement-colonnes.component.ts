import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  input,
  numberAttribute,
} from '@angular/core';

const CENT = 100;
const CHIFFRES = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

/**
 * Rideau de chargement posé sur son contenu. Mouvement coupé ou réduit : il apparaît et disparaît d'un coup.
 */
@Component({
  selector: 'ngs-chargement-colonnes',
  templateUrl: './chargement-colonnes.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChargementColonnesComponent {
  /** Avancement de 0 à 100. */
  readonly valeur = input.required<number, unknown>({ transform: numberAttribute });
  readonly libelle = input('Chargement');
  readonly colonnes = input(5, { transform: numberAttribute });
  /** false : aucun mouvement (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly chiffres = CHIFFRES;
  protected readonly borne = computed(() => Math.round(Math.min(Math.max(this.valeur(), 0), CENT)));
  protected readonly pret = computed(() => this.borne() === CENT);
  protected readonly rangs = computed(() => Array.from({ length: this.colonnes() }, (_, i) => i));
  /** Centaines, dizaines, unités : combien de chiffres chaque rouleau a fait passer. */
  protected readonly rouleaux = computed(() => {
    const valeur = this.borne();
    return [
      { cle: 'c', chiffre: Math.floor(valeur / CENT), utile: valeur >= CENT },
      { cle: 'd', chiffre: Math.floor(valeur / 10) % 10, utile: valeur >= 10 },
      { cle: 'u', chiffre: valeur % 10, utile: true },
    ];
  });
}
