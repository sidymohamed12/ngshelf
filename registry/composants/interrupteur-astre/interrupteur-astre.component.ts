import { ChangeDetectionStrategy, Component, booleanAttribute, input, model } from '@angular/core';

let compteur = 0;

const RAYONS = [0, 1, 2, 3, 4, 5, 6, 7];
const ETOILES = [
  { x: 14, y: 13, r: 1.6 },
  { x: 25, y: 24, r: 1.1 },
  { x: 31, y: 11, r: 1.2 },
  { x: 17, y: 29, r: 1 },
];

/**
 * Interrupteur de thème. Il ne change pas le thème lui-même : il vous donne sa valeur. Mouvement coupé ou
 * réduit : l'astre change d'un coup.
 */
@Component({
  selector: 'ngs-interrupteur-astre',
  templateUrl: './interrupteur-astre.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InterrupteurAstreComponent {
  readonly libelle = input('Thème sombre');
  /** Vrai la nuit, à liaison bidirectionnelle `[(nuit)]`. */
  readonly nuit = model(false);
  /** false : aucun mouvement (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly id = 'ngs-interrupteur-astre-' + compteur++;
  protected readonly rayons = RAYONS;
  protected readonly etoiles = ETOILES;
}
