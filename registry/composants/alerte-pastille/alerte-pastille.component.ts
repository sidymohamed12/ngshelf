import { ChangeDetectionStrategy, Component, booleanAttribute, input, model } from '@angular/core';

/**
 * Alerte réductible. Le même bouton la range et la rouvre : le focus ne se perd pas. Mouvement coupé ou réduit :
 * elle change de forme d'un coup.
 */
@Component({
  selector: 'ngs-alerte-pastille',
  templateUrl: './alerte-pastille.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AlertePastilleComponent {
  readonly titre = input.required<string>();
  readonly texte = input('');
  readonly genre = input<'info' | 'danger'>('info');
  /** Faux quand l'alerte est rangée, à liaison bidirectionnelle `[(ouverte)]`. */
  readonly ouverte = model(true);
  /** false : aucun mouvement (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });
}
