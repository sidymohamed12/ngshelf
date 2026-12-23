import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  effect,
  input,
  model,
  numberAttribute,
  output,
  untracked,
} from '@angular/core';

export interface FormuleCurseur {
  readonly nom: string;
  /** Taille jusqu'à laquelle la formule s'applique, comprise. */
  readonly jusqua: number;
  /** Prix par personne et par mois. */
  readonly prix: number;
  readonly atouts: readonly string[];
}

let compteur = 0;

const MAX_POINTS = 100;
const RETARD_POINT_MS = 14;
const RETARD_POINT_MAX = 420;

/**
 * Tarif réglé par un curseur : le prix roule, un point s'allume par personne, et la formule atteinte s'ouvre.
 * Le curseur est un `<input type="range">` natif, le prix est annoncé en toutes lettres. Mouvement coupé ou
 * réduit : prix et points changent d'un coup.
 */
@Component({
  selector: 'ngs-tarifs-curseur',
  templateUrl: './tarifs-curseur.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TarifsCurseurComponent {
  readonly titre = input.required<string>();
  readonly niveauTitre = input<1 | 2>(2);
  readonly texte = input('');
  /** Formules, par taille croissante ; la dernière vaut au-delà de sa limite. */
  readonly formules = input.required<readonly FormuleCurseur[]>();
  /** Taille choisie, à liaison bidirectionnelle `[(quantite)]`. */
  readonly quantite = model(8);
  /** Taille maximale du curseur, 100 au plus. */
  readonly max = input(60, { transform: numberAttribute });
  readonly unite = input('personnes');
  readonly devise = input('€');
  readonly action = input('Commencer');
  /** Émis avec la taille choisie. */
  readonly choisir = output<number>();
  /** false : aucun mouvement (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly id = 'ngs-tarifs-curseur-' + compteur++;
  protected readonly rouleau = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
  protected readonly borne = computed(() => Math.min(MAX_POINTS, Math.max(2, this.max())));
  protected readonly taille = computed(() =>
    Math.min(this.borne(), Math.max(1, Math.round(this.quantite()))),
  );
  protected readonly rang = computed(() => {
    const rang = this.formules().findIndex((formule) => this.taille() <= formule.jusqua);
    return rang < 0 ? this.formules().length - 1 : rang;
  });
  protected readonly total = computed(
    () => this.taille() * (this.formules()[this.rang()]?.prix ?? 0),
  );
  /** Chiffres du prix, repérés depuis la droite : les unités gardent leur colonne. */
  protected readonly colonnes = computed(() => {
    const chiffres = [...String(this.total())];
    return chiffres.map((chiffre, i) => {
      const place = chiffres.length - 1 - i;
      return { place, chiffre: Number(chiffre), millier: place > 0 && place % 3 === 0 };
    });
  });
  protected readonly points = computed(() => {
    const taille = this.taille();
    return Array.from({ length: this.borne() }, (_, i) => ({
      allume: i < taille,
      retard: Math.min(RETARD_POINT_MAX, Math.abs(i - this.#precedente) * RETARD_POINT_MS),
    }));
  });
  /** Taille d'avant : la vague part de l'ancien bord. */
  #precedente = 0;

  constructor() {
    effect(() => {
      this.points();
      this.#precedente = untracked(this.taille);
    });
  }

  protected regler(evenement: Event): void {
    this.quantite.set((evenement.target as HTMLInputElement).valueAsNumber);
  }
}
