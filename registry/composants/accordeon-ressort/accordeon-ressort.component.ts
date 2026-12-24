import { ChangeDetectionStrategy, Component, booleanAttribute, input, model } from '@angular/core';

export interface LigneAccordeon {
  readonly titre: string;
  readonly texte: string;
}

let compteur = 0;

/**
 * Accordéon à une seule ligne ouverte. Mouvement coupé ou réduit : les lignes s'ouvrent et se ferment d'un coup.
 */
@Component({
  selector: 'ngs-accordeon-ressort',
  templateUrl: './accordeon-ressort.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AccordeonRessortComponent {
  readonly lignes = input.required<readonly LigneAccordeon[]>();
  /** Rang de la ligne ouverte, -1 si tout est fermé, à liaison bidirectionnelle `[(ouverte)]`. */
  readonly ouverte = model(-1);
  readonly niveauTitre = input<2 | 3 | 4>(3);
  /** false : aucun mouvement (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly id = 'ngs-accordeon-ressort-' + compteur++;

  protected basculer(rang: number): void {
    this.ouverte.update((ouverte) => (ouverte === rang ? -1 : rang));
  }

  /** Arrondi du haut : première ligne, ligne ouverte, ou ligne qui suit la ligne ouverte. */
  protected detacheHaut(rang: number): boolean {
    const ouverte = this.ouverte();
    return rang === 0 || rang === ouverte || (ouverte >= 0 && rang === ouverte + 1);
  }

  protected detacheBas(rang: number): boolean {
    const ouverte = this.ouverte();
    return rang === this.lignes().length - 1 || rang === ouverte || rang === ouverte - 1;
  }
}
