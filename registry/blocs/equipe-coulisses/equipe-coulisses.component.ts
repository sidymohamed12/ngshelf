import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  effect,
  input,
  model,
  signal,
  untracked,
} from '@angular/core';

export interface PersonneCoulisses {
  readonly nom: string;
  readonly role: string;
  readonly image: string;
}

export interface GroupeCoulisses {
  readonly nom: string;
  readonly personnes: readonly PersonneCoulisses[];
}

let compteur = 0;

/**
 * Équipe présentée par métier. Le groupe quitté plonge sous sa ligne pendant que le groupe choisi en sort.
 * Mouvement coupé ou réduit : les groupes se remplacent d'un coup.
 */
@Component({
  selector: 'ngs-equipe-coulisses',
  templateUrl: './equipe-coulisses.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EquipeCoulissesComponent {
  readonly titre = input.required<string>();
  readonly niveauTitre = input<1 | 2>(2);
  readonly texte = input('');
  readonly groupes = input.required<readonly GroupeCoulisses[]>();
  /** Rang du groupe en scène, à liaison bidirectionnelle `[(actif)]`. */
  readonly actif = model(0);
  /** false : aucun mouvement (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly id = 'ngs-equipe-coulisses-' + compteur++;
  /** Groupe en scène et groupe qu'il remplace, qui joue sa sortie. */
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

  protected etatDe(rang: number): 'ici' | 'sorti' | 'attente' {
    const { ici, sorti } = this.#etat();
    if (rang === ici) return 'ici';
    return rang === sorti ? 'sorti' : 'attente';
  }
}
