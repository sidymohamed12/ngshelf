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

export interface Intercalaire {
  readonly libelle: string;
  readonly titre: string;
  readonly texte: string;
}

let compteur = 0;

/**
 * Onglets de classeur, au clic ou aux flèches. Mouvement coupé ou réduit : les fiches se remplacent d'un coup.
 */
@Component({
  selector: 'ngs-onglets-intercalaires',
  templateUrl: './onglets-intercalaires.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OngletsIntercalairesComponent {
  readonly libelle = input.required<string>();
  readonly onglets = input.required<readonly Intercalaire[]>();
  /** Rang de l'onglet ouvert, à liaison bidirectionnelle `[(actif)]`. */
  readonly actif = model(0);
  /** false : aucun mouvement (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly id = 'ngs-onglets-intercalaires-' + compteur++;
  readonly #hote = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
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

  /** Flèches, Début et Fin : choisit et déplace le focus. */
  protected frapper(evenement: KeyboardEvent): void {
    const [total, ici] = [this.onglets().length, this.actif()];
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
