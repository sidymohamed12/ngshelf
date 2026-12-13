import { Component, computed, input } from '@angular/core';
import { CHEMIN_SPRITE } from '../icone/icones';

/** Disposition du logo : horizontale (en-tête, menu mobile) ou empilée (pied de page). */
export type VarianteMarque = 'horizontale' | 'empilee';

const SYMBOLES: Readonly<Record<VarianteMarque, string>> = {
  horizontale: `${CHEMIN_SPRITE}#ngshelf-logo`,
  empilee: `${CHEMIN_SPRITE}#ngshelf-logo-empile`,
};

/**
 * Marque : logo NgShelf (symbole du sprite, aux couleurs du thème via --logo-tuile, --logo-etagere
 * et --logo-lettre). Le logo contient « ng » et « shelf » : aucun texte à côté.
 * À placer dans un élément .ngs-brand (lien ou span), qui porte le nom accessible.
 */
@Component({
  selector: 'app-marque',
  host: { class: 'contents' },
  template: `
    <svg
      class="ngs-brand__logo"
      [class.ngs-brand__logo--empile]="variante() === 'empilee'"
      aria-hidden="true"
      focusable="false"
    >
      <use [attr.href]="symbole()" />
    </svg>
  `,
})
export class MarqueComponent {
  readonly variante = input<VarianteMarque>('horizontale');
  protected readonly symbole = computed(() => SYMBOLES[this.variante()]);
}
