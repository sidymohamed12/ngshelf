import {
  ChangeDetectionStrategy,
  Component,
  DOCUMENT,
  DestroyRef,
  ElementRef,
  afterNextRender,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  model,
  signal,
  untracked,
} from '@angular/core';

export interface LigneClassement {
  readonly nom: string;
  /** Une valeur par période. */
  readonly valeurs: readonly number[];
}

let compteur = 0;

const DUREE_MS = 1100;
const NOMBRES = new Intl.NumberFormat('fr-FR');

function mouvementPermis(hote: HTMLElement, animations: boolean): boolean {
  if (!animations || hote.closest('.ngs-sans-animation')) return false;
  return !hote.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
}

/**
 * Classement animé d'une période à l'autre. L'ordre lu est celui des rangs. Mouvement coupé ou réduit : il change
 * d'un coup.
 */
@Component({
  selector: 'ngs-classement-courses',
  templateUrl: './classement-courses.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ClassementCoursesComponent {
  readonly titre = input.required<string>();
  readonly niveauTitre = input<1 | 2>(2);
  readonly texte = input('');
  readonly periodes = input.required<readonly string[]>();
  readonly lignes = input.required<readonly LigneClassement[]>();
  readonly unite = input('');
  /** Rang de la période, à liaison bidirectionnelle `[(actif)]`. */
  readonly actif = model(0);
  /** false : aucun mouvement (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly id = 'ngs-classement-courses-' + compteur++;
  /** Valeurs affichées, en route vers celles de la période. */
  readonly #affichees = signal<readonly number[]>([]);
  readonly #cibles = computed(() => this.lignes().map(({ valeurs }) => valeurs[this.actif()] ?? 0));
  protected readonly barres = computed(() => {
    const cibles = this.#cibles();
    const valeurs = this.#affichees().length === cibles.length ? this.#affichees() : cibles;
    const maximum = Math.max(...valeurs, 1);
    return this.lignes().map(({ nom }, rang) => ({
      nom,
      rang: valeurs.filter(
        (valeur, autre) =>
          valeur > (valeurs[rang] ?? 0) || (valeur === valeurs[rang] && autre < rang),
      ).length,
      part: (valeurs[rang] ?? 0) / maximum,
      affiche: NOMBRES.format(Math.round(valeurs[rang] ?? 0)),
    }));
  });
  protected readonly resume = computed(() =>
    [...this.barres()]
      .map((barre, rang) => ({ nom: barre.nom, valeur: this.#cibles()[rang] ?? 0 }))
      .sort((a, b) => b.valeur - a.valeur)
      .map(({ nom, valeur }) => `${nom} : ${NOMBRES.format(valeur)} ${this.unite()}`.trim()),
  );
  readonly #hote = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly #fenetre = inject(DOCUMENT).defaultView;
  #image = 0;

  constructor() {
    const pret = signal(false);
    afterNextRender(() => pret.set(true));
    effect(() => {
      const cibles = this.#cibles();
      if (pret()) untracked(() => this.#viser(cibles));
    });
    inject(DestroyRef).onDestroy(() => this.#arreter());
  }

  #arreter(): void {
    if (this.#image) this.#fenetre?.cancelAnimationFrame(this.#image);
    this.#image = 0;
  }

  #viser(cibles: readonly number[]): void {
    this.#arreter();
    const departs = this.#affichees();
    const directe =
      departs.length !== cibles.length || !mouvementPermis(this.#hote, this.animations());
    if (directe) return this.#affichees.set(cibles);
    let debut = 0;
    const avancer = (instant: number): void => {
      debut ||= instant;
      const part = Math.min((instant - debut) / DUREE_MS, 1);
      const doux = part < 0.5 ? 4 * part ** 3 : 1 - (-2 * part + 2) ** 3 / 2;
      this.#affichees.set(
        cibles.map((cible, rang) => {
          const depart = departs[rang] ?? 0;
          return depart + (cible - depart) * doux;
        }),
      );
      this.#image = part < 1 ? (this.#fenetre?.requestAnimationFrame(avancer) ?? 0) : 0;
    };
    this.#image = this.#fenetre?.requestAnimationFrame(avancer) ?? 0;
  }
}
