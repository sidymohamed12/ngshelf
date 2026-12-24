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
} from '@angular/core';

const MAXIMUM = 9;

/**
 * Pagination courte, pour un carrousel ou des étapes. Mouvement coupé ou réduit : la pastille se pose d'un coup.
 */
@Component({
  selector: 'ngs-pagination-chenille',
  templateUrl: './pagination-chenille.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PaginationChenilleComponent {
  readonly libelle = input.required<string>();
  readonly total = input.required<number, unknown>({ transform: numberAttribute });
  /** Rang de la page, à partir de 0, à liaison bidirectionnelle `[(actif)]`. */
  readonly actif = model(0);
  /** false : aucun mouvement (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly pages = computed(() =>
    Array.from({ length: Math.min(this.total(), MAXIMUM) }, (_, rang) => rang),
  );
  protected readonly sens = signal('avant');

  constructor() {
    let precedent = 0;
    effect(() => {
      const actif = this.actif();
      if (actif !== precedent) this.sens.set(actif > precedent ? 'avant' : 'arriere');
      precedent = actif;
    });
  }

  protected avancer(pas: number): void {
    const total = this.pages().length;
    this.actif.update((actif) => (actif + pas + total) % total);
  }
}
