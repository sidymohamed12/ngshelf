import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  input,
  numberAttribute,
} from '@angular/core';

/**
 * Avancement d'un parcours, piloté par `actif`. Mouvement coupé ou réduit : il change d'un coup.
 */
@Component({
  selector: 'ngs-etapes-ruban',
  templateUrl: './etapes-ruban.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EtapesRubanComponent {
  readonly libelle = input.required<string>();
  readonly etapes = input.required<readonly string[]>();
  readonly actif = input(0, { transform: numberAttribute });
  /** false : aucun mouvement (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly part = computed(() => {
    const dernier = Math.max(this.etapes().length - 1, 1);
    return Math.min(Math.max(this.actif() / dernier, 0), 1);
  });
  /** Nom affiché : le dernier reste quand le parcours est fini. */
  protected readonly nomme = computed(() => Math.min(this.actif(), this.etapes().length - 1));
}
