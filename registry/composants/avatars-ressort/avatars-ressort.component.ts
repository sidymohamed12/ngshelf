import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  input,
  numberAttribute,
  output,
  signal,
} from '@angular/core';

export interface PersonneAvatar {
  readonly nom: string;
  readonly image: string;
}

const PORTEE = 3;

/**
 * Rangée d'avatars qui s'écartent autour de celui que l'on vise. Chaque avatar est un bouton : le nom
 * apparaît aussi au clavier et au toucher. Au-delà de `visibles`, un bouton déplie le reste. Mouvement coupé
 * ou réduit : le nom apparaît, sans ressort.
 */
@Component({
  selector: 'ngs-avatars-ressort',
  templateUrl: './avatars-ressort.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AvatarsRessortComponent {
  /** Nom du groupe pour les lecteurs d'écran. */
  readonly libelle = input.required<string>();
  readonly personnes = input.required<readonly PersonneAvatar[]>();
  /** Avatars montrés avant le bouton « +N ». */
  readonly visibles = input(5, { transform: numberAttribute });
  /** Écart pris par les voisins de l'avatar visé, en pixels. */
  readonly ecart = input(16, { transform: numberAttribute });
  /** Émis avec le rang de l'avatar cliqué. */
  readonly choisie = output<number>();
  /** false : aucun mouvement (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly vise = signal(-1);
  protected readonly deplie = signal(false);
  protected readonly reste = computed(() =>
    this.deplie() ? 0 : Math.max(0, this.personnes().length - this.visibles()),
  );
  protected readonly montrees = computed(() => {
    const vise = this.vise();
    const personnes = this.personnes();
    return personnes.slice(0, personnes.length - this.reste()).map((personne, i) => ({
      ...personne,
      decalage: this.#decaler(i, vise),
      retard: Math.max(0, i - this.visibles()) * 40,
    }));
  });
  protected readonly decalageReste = computed(() =>
    this.#decaler(this.montrees().length, this.vise()),
  );

  #decaler(rang: number, vise: number): number {
    const distance = rang - vise;
    if (vise < 0 || !distance || Math.abs(distance) > PORTEE) return 0;
    return Math.sign(distance) * this.ecart() * (1 - (Math.abs(distance) - 1) / PORTEE);
  }
}
