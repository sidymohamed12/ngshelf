import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  model,
  signal,
} from '@angular/core';

export interface JourCreneaux {
  /** Date en `AAAA-MM-JJ`. */
  readonly date: string;
  /** Heures libres, en `HH:MM` ; vide si le jour est complet. */
  readonly heures: readonly string[];
}

let compteur = 0;

/** Midi, en temps universel : la date reste la même partout. */
function dire(date: string, options: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat('fr-FR', { ...options, timeZone: 'UTC' }).format(
    new Date(`${date}T12:00:00Z`),
  );
}

/**
 * Choix d'un jour puis d'une heure ; flèches pour passer d'un jour à l'autre. Mouvement coupé ou réduit : les
 * horaires changent d'un coup.
 */
@Component({
  selector: 'ngs-calendrier-creneaux',
  templateUrl: './calendrier-creneaux.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CalendrierCreneauxComponent {
  readonly libelle = input.required<string>();
  readonly jours = input.required<readonly JourCreneaux[]>();
  /** Créneau choisi, à liaison bidirectionnelle `[(choix)]`. */
  readonly choix = model('');
  /** false : aucun mouvement (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly id = 'ngs-calendrier-creneaux-' + compteur++;
  protected readonly actif = signal(0);
  protected readonly semaine = computed(() =>
    this.jours().map(({ date, heures }) => ({
      date,
      heures,
      court: dire(date, { weekday: 'short' }).replace('.', ''),
      numero: dire(date, { day: 'numeric' }),
      long: dire(date, { weekday: 'long', day: 'numeric', month: 'long' }),
    })),
  );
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
    const [total, ici] = [this.jours().length, this.actif()];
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
