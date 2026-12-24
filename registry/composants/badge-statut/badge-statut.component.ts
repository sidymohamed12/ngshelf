import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  effect,
  input,
  signal,
} from '@angular/core';

/** neutre : point ; cours : horloge ; succes : coche ; echec : croix. */
export type TonStatut = 'neutre' | 'cours' | 'succes' | 'echec';

export interface Statut {
  readonly cle: string;
  readonly libelle: string;
  readonly ton: TonStatut;
}

const TRACES: Readonly<Record<TonStatut, string>> = {
  neutre: 'M8 5a3 3 0 1 1 0 6 3 3 0 0 1 0-6Z',
  cours: 'M8 4.5V8l2.5 1.5M8 1.75a6.25 6.25 0 1 1-.01 0',
  succes: 'M3 8.5 6.5 12 13 4.5',
  echec: 'M4 4l8 8M12 4l-8 8',
};

/**
 * Badge de statut. Le nouveau statut est annoncé poliment. Mouvement coupé ou réduit : il change d'un coup.
 */
@Component({
  selector: 'ngs-badge-statut',
  templateUrl: './badge-statut.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BadgeStatutComponent {
  readonly statuts = input.required<readonly Statut[]>();
  /** `cle` du statut affiché. */
  readonly actuel = input.required<string>();
  /** false : aucun mouvement (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly traces = TRACES;
  protected readonly rang = computed(() =>
    this.statuts().findIndex(({ cle }) => cle === this.actuel()),
  );
  protected readonly statut = computed(() => this.statuts()[this.rang()]);
  /** Statut qui joue sa sortie. */
  readonly #sorti = signal(-1);

  constructor() {
    let avant: number | undefined;
    effect(() => {
      const ici = this.rang();
      if (avant !== undefined && avant !== ici) this.#sorti.set(avant);
      avant = ici;
    });
  }

  protected etatDe(rang: number): 'ici' | 'sorti' | 'attente' {
    if (rang === this.rang()) return 'ici';
    return rang === this.#sorti() ? 'sorti' : 'attente';
  }
}
