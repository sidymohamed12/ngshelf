import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  effect,
  input,
  model,
  numberAttribute,
  signal,
  untracked,
} from '@angular/core';

export interface PhotoPersienne {
  readonly image: string;
  /** Ce que montre la photo, écrit sous l'image. */
  readonly legende: string;
}

let compteur = 0;

const FACES = 4;

/** Rang ramené entre 0 et `total`, même s'il est négatif. */
function boucler(rang: number, total: number): number {
  return total ? ((rang % total) + total) % total : 0;
}

/**
 * Galerie dont la photo est montée sur des lames à quatre faces. À chaque changement, la photo suivante est
 * posée sur la face cachée, puis tout pivote d'un quart de tour. Mouvement coupé ou réduit : la photo change
 * d'un coup.
 */
@Component({
  selector: 'ngs-galerie-persiennes',
  templateUrl: './galerie-persiennes.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GaleriePersiennesComponent {
  readonly titre = input.required<string>();
  readonly niveauTitre = input<1 | 2>(2);
  readonly texte = input('');
  readonly photos = input.required<readonly PhotoPersienne[]>();
  /** Rang de la photo montrée, à liaison bidirectionnelle `[(actif)]`. */
  readonly actif = model(0);
  readonly lames = input(9, { transform: numberAttribute });
  /** false : aucun mouvement (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly id = 'ngs-galerie-persiennes-' + compteur++;
  protected readonly rangs = computed(() => Array.from({ length: this.lames() }, (_, i) => i));
  /** Quarts de tour faits depuis le début, et photo posée sur chacune des quatre faces. */
  protected readonly pose = signal<{ tour: number; faces: readonly number[] }>({
    tour: 0,
    faces: [0],
  });
  readonly #etat = signal({ ici: 0, sorti: -1 });
  #sens = 1;

  constructor() {
    let premier = true;
    effect(() => {
      const ici = boucler(this.actif(), this.photos().length);
      const { ici: avant } = untracked(this.#etat);
      if (ici !== avant) {
        this.#etat.set({ ici, sorti: premier ? -1 : avant });
        const { tour, faces } = untracked(this.pose);
        const suivant = premier ? tour : tour + this.#sens;
        const pose = Array.from({ length: FACES }, (_, face) => faces[face] ?? -1);
        pose[boucler(suivant, FACES)] = ici;
        this.pose.set({ tour: suivant, faces: pose });
      }
      premier = false;
    });
  }

  protected aller(pas: number): void {
    this.#sens = pas;
    this.actif.update((rang) => boucler(rang + pas, this.photos().length));
  }

  protected etatDe(rang: number): 'ici' | 'sorti' | 'attente' {
    const { ici, sorti } = this.#etat();
    if (rang === ici) return 'ici';
    return rang === sorti ? 'sorti' : 'attente';
  }
}
