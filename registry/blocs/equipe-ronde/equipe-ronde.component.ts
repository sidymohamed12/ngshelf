import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  booleanAttribute,
  effect,
  inject,
  input,
  model,
  signal,
} from '@angular/core';

export interface MembreRonde {
  readonly nom: string;
  readonly role: string;
  readonly photo: string;
}

let compteur = 0;

/**
 * Équipe en cercle, au clic ou aux flèches. Mouvement coupé ou réduit : la ronde change d'un coup.
 */
@Component({
  selector: 'ngs-equipe-ronde',
  templateUrl: './equipe-ronde.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EquipeRondeComponent {
  readonly titre = input.required<string>();
  readonly niveauTitre = input<1 | 2>(2);
  readonly membres = input.required<readonly MembreRonde[]>();
  /** Rang de la personne en haut, à liaison bidirectionnelle `[(actif)]`. */
  readonly actif = model(0);
  /** false : aucun mouvement (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly id = 'ngs-equipe-ronde-' + compteur++;
  /** Rotation en tours : elle cumule, pour toujours prendre le chemin le plus court. */
  protected readonly tours = signal(0);
  readonly #sorti = signal(-1);
  protected readonly sens = signal(1);
  readonly #hote = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  constructor() {
    let avant = 0;
    effect(() => {
      const actif = this.actif();
      const total = this.membres().length;
      if (actif === avant) return;
      const ecart = (actif - avant + total) % total;
      const court = ecart > total / 2 ? ecart - total : ecart;
      this.tours.update((tours) => tours - court / total);
      this.sens.set(Math.sign(court));
      this.#sorti.set(avant);
      avant = actif;
    });
  }

  protected etatDe(rang: number): 'ici' | 'sorti' | 'attente' {
    if (rang === this.actif()) return 'ici';
    return rang === this.#sorti() ? 'sorti' : 'attente';
  }

  /** Flèches, Début et Fin : choisit et déplace le focus. */
  protected frapper(evenement: KeyboardEvent): void {
    const [total, ici] = [this.membres().length, this.actif()];
    const cibles: Readonly<Record<string, number | undefined>> = {
      ArrowRight: ici + 1,
      ArrowDown: ici + 1,
      ArrowLeft: ici - 1,
      ArrowUp: ici - 1,
      Home: 0,
      End: total - 1,
    };
    const cible = cibles[evenement.key];
    if (cible === undefined) return;
    evenement.preventDefault();
    const rang = (cible + total) % total;
    this.actif.set(rang);
    this.#hote.querySelectorAll<HTMLElement>('[data-rang]')[rang]?.focus({ preventScroll: true });
  }
}
