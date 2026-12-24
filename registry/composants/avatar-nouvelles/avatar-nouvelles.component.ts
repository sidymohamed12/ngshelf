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

export interface PhotoNouvelle {
  readonly src: string;
  readonly alt: string;
}

/** Vide laissé entre deux arcs, en centièmes de tour. */
const ECART = 3.5;

/**
 * Portrait à toucher pour passer d'une nouvelle à la suivante ; après la dernière, on revient au portrait.
 * Mouvement coupé ou réduit : les photos se remplacent d'un coup.
 */
@Component({
  selector: 'ngs-avatar-nouvelles',
  templateUrl: './avatar-nouvelles.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AvatarNouvellesComponent {
  readonly nom = input.required<string>();
  readonly photos = input.required<readonly PhotoNouvelle[]>();
  /** Nombre de nouvelles vues, à liaison bidirectionnelle `[(vues)]`. */
  readonly vues = model(0);
  /** false : aucun mouvement (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly actif = computed(() => Math.min(this.vues(), this.photos().length - 1));
  protected readonly arcs = computed(() => {
    const total = this.photos().length - 1;
    const part = 100 / Math.max(total, 1);
    return Array.from({ length: total }, (_, rang) => ({
      rang,
      longueur: total > 1 ? part - ECART : part,
      depart: rang * part,
    }));
  });
  protected readonly annonce = computed(
    () => `${this.nom()}, ${this.actif()} nouvelle(s) vue(s) sur ${this.photos().length - 1}`,
  );
  /** Rang qui joue sa sortie, et sens du dernier changement. */
  readonly #sorti = signal(-1);
  protected readonly sens = signal(1);

  constructor() {
    let avant: number | undefined;
    effect(() => {
      const ici = this.actif();
      if (avant !== undefined && avant !== ici) {
        this.sens.set(ici > avant ? 1 : -1);
        this.#sorti.set(avant);
      }
      avant = ici;
    });
  }

  protected etatDe(rang: number): 'ici' | 'sorti' | 'attente' {
    if (rang === this.actif()) return 'ici';
    return rang === this.#sorti() ? 'sorti' : 'attente';
  }

  protected avancer(): void {
    this.vues.set((this.actif() + 1) % this.photos().length);
  }
}
