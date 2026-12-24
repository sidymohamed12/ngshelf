import { Component, computed, input } from '@angular/core';
import { DESCRIPTIONS_CATEGORIE, LIBELLES_CATEGORIE } from '@core/i18n/textes.fr';
import { ExplorateurComponent } from '@shared/components/explorateur/explorateur.component';
import { RailTypesComponent } from '@shared/components/rail-types/rail-types.component';
import { Categorie } from '@shared/models/taxonomie.model';
import { classeCategorie } from '@shared/utils/taxonomie-affichage';

/**
 * Page d'une catégorie (/composants, /blocs, /templates), prérendue (ADR 0004) : son titre,
 * ses types sur une ligne, puis la planche filtrable. La catégorie arrive en input depuis `data`
 * de la route (withComponentInputBinding).
 */
@Component({
  selector: 'app-categorie',
  imports: [RailTypesComponent, ExplorateurComponent],
  templateUrl: './categorie.component.html',
})
export class CategorieComponent {
  readonly categorie = input.required<Categorie>();

  protected readonly portee = computed(() => ({ categorie: this.categorie() }));

  protected readonly titre = computed(() => LIBELLES_CATEGORIE[this.categorie()].pluriel);
  protected readonly description = computed(() => DESCRIPTIONS_CATEGORIE[this.categorie()]);
  protected readonly classe = computed(() => classeCategorie(this.categorie()));
}
