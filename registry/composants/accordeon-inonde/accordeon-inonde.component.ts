import { ChangeDetectionStrategy, Component, booleanAttribute, input, model } from '@angular/core';

export interface LigneInonde {
  readonly titre: string;
  readonly texte: string;
}

let compteur = 0;

/**
 * Accordéon à une ligne ouverte. Au clavier, la couleur part du milieu du titre. Mouvement coupé ou réduit : la
 * ligne s'ouvre d'un coup.
 */
@Component({
  selector: 'ngs-accordeon-inonde',
  templateUrl: './accordeon-inonde.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AccordeonInondeComponent {
  readonly lignes = input.required<readonly LigneInonde[]>();
  readonly niveauTitre = input<2 | 3 | 4>(3);
  /** Rang de la ligne ouverte, -1 si tout est fermé, à liaison bidirectionnelle `[(ouverte)]`. */
  readonly ouverte = model(-1);
  /** false : aucun mouvement (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly id = 'ngs-accordeon-inonde-' + compteur++;

  protected basculer({ clientX, clientY, detail, currentTarget }: MouseEvent, rang: number): void {
    const bouton = currentTarget as HTMLElement;
    const ligne = bouton.closest<HTMLElement>('[data-ligne]');
    const { left, top, width, height } = bouton.getBoundingClientRect();
    // `detail` vaut 0 quand le clic vient du clavier.
    const [x, y] = detail ? [clientX - left, clientY - top] : [width / 2, height / 2];
    ligne?.style.setProperty('--x', `${Math.round(x)}px`);
    ligne?.style.setProperty('--y', `${Math.round(y)}px`);
    this.ouverte.update((ouverte) => (ouverte === rang ? -1 : rang));
  }
}
