import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  effect,
  input,
  model,
  signal,
} from '@angular/core';

export interface PersonnePrenom {
  readonly prenom: string;
  readonly role: string;
  readonly image: string;
}

let compteur = 0;

/**
 * Équipe dont les prénoms prennent la place du titre. Les lettres sont décoratives : chaque portrait porte son
 * nom. Mouvement coupé ou réduit : tout change d'un coup.
 */
@Component({
  selector: 'ngs-equipe-prenoms',
  templateUrl: './equipe-prenoms.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EquipePrenomsComponent {
  readonly titre = input.required<string>();
  readonly niveauTitre = input<1 | 2>(2);
  readonly personnes = input.required<readonly PersonnePrenom[]>();
  /** Rang de la personne visée, -1 pour montrer le titre, à liaison bidirectionnelle `[(active)]`. */
  readonly active = model(-1);
  /** false : aucun mouvement (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly id = 'ngs-equipe-prenoms-' + compteur++;
  /** Mot qui joue sa sortie. */
  readonly #sorti = signal<number | null>(null);
  protected readonly mots = computed(() =>
    this.personnes().map(({ prenom, role }) => ({ lettres: [...prenom], role })),
  );
  protected readonly plusLong = computed(() =>
    Math.max(5, ...this.mots().map(({ lettres }) => lettres.length)),
  );

  constructor() {
    let avant: number | undefined;
    effect(() => {
      const ici = this.active();
      if (avant !== undefined && avant !== ici) this.#sorti.set(avant);
      avant = ici;
    });
  }

  protected etatDe(rang: number): 'ici' | 'sorti' | 'attente' {
    if (rang === this.active()) return 'ici';
    return rang === this.#sorti() ? 'sorti' : 'attente';
  }

  protected quitter({ relatedTarget, currentTarget }: FocusEvent): void {
    if (!(currentTarget as HTMLElement).contains(relatedTarget as Node | null)) this.active.set(-1);
  }
}
