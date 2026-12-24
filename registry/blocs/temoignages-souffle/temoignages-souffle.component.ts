import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  effect,
  input,
  model,
  signal,
  untracked,
} from '@angular/core';

export interface AvisSouffle {
  readonly texte: string;
  readonly nom: string;
  readonly role: string;
  readonly image: string;
}

let compteur = 0;

/**
 * Témoignages dont les mots se posent puis s'envolent. Chaque texte reste une phrase entière pour les lecteurs
 * d'écran. Mouvement coupé ou réduit : les témoignages se remplacent d'un coup.
 */
@Component({
  selector: 'ngs-temoignages-souffle',
  templateUrl: './temoignages-souffle.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TemoignagesSouffleComponent {
  readonly titre = input.required<string>();
  readonly niveauTitre = input<1 | 2>(2);
  readonly avis = input.required<readonly AvisSouffle[]>();
  /** Rang du témoignage montré, à liaison bidirectionnelle `[(actif)]`. */
  readonly actif = model(0);
  /** false : aucun mouvement (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly id = 'ngs-temoignages-souffle-' + compteur++;
  protected readonly textes = computed(() => this.avis().map(({ texte }) => texte.split(' ')));
  readonly #etat = signal({ ici: 0, sorti: -1 });

  constructor() {
    let premier = true;
    effect(() => {
      const ici = this.actif();
      const { ici: avant } = untracked(this.#etat);
      if (ici !== avant) this.#etat.set({ ici, sorti: premier ? -1 : avant });
      premier = false;
    });
  }

  protected aller(pas: number): void {
    const total = this.avis().length;
    this.actif.update((rang) => (rang + pas + total) % total);
  }

  protected etatDe(rang: number): 'ici' | 'sorti' | 'attente' {
    const { ici, sorti } = this.#etat();
    if (rang === ici) return 'ici';
    return rang === sorti ? 'sorti' : 'attente';
  }
}
