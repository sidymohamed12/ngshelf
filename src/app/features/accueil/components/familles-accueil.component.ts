import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DESCRIPTIONS_CATEGORIE, LIBELLES_CATEGORIE, libelleCompte } from '@core/i18n/textes.fr';
import { TEXTES_ACCUEIL } from '@core/i18n/textes-accueil';
import { cheminCategorie } from '@core/registre/chemins';
import { COMPTEURS } from '@core/registre/registre.donnees';
import { IconeComponent } from '@shared/components/icone/icone.component';
import { PlancheComponent } from '@shared/components/planche/planche.component';
import { EntreeIndex } from '@shared/models/index-catalogue.model';
import { CATEGORIES, Categorie } from '@shared/models/taxonomie.model';
import { classeCategorie } from '@shared/utils/taxonomie-affichage';
import { SLUGS_FAMILLES } from '../accueil.donnees';

interface Famille {
  readonly categorie: Categorie;
  readonly classe: string;
  readonly nom: string;
  readonly compte: string;
  readonly texte: string;
  /** Texte et chemin du lien vers la page de la famille ; absents quand la famille est vide. */
  readonly lien: { readonly libelle: string; readonly chemin: string } | null;
  readonly cases: readonly EntreeIndex[];
}

const LIBELLE_LIEN: Partial<Record<Categorie, string>> = {
  composant: TEXTES_ACCUEIL.famillesComposantsCta,
  bloc: TEXTES_ACCUEIL.famillesBlocsCta,
};

/**
 * « Trois familles de pièces » : un panneau par catégorie, couleur de la famille, nom qui prend du poids au
 * défilement (la page épingle la section et la fait défiler à l'horizontale à partir de 1024 px). Les
 * compteurs viennent du registre. Les cases de la vitrine d'un panneau ne s'affichent que si l'index est chargé
 * (sinon la planche, juste au-dessus, porte déjà l'état d'erreur).
 */
@Component({
  selector: 'app-familles-accueil',
  imports: [RouterLink, IconeComponent, PlancheComponent],
  templateUrl: './familles-accueil.component.html',
})
export class FamillesAccueilComponent {
  readonly entrees = input.required<readonly EntreeIndex[] | null>();

  protected readonly t = TEXTES_ACCUEIL;

  protected readonly familles = computed<readonly Famille[]>(() => {
    const entrees = this.entrees() ?? [];
    return CATEGORIES.map((categorie) => {
      const compte = COMPTEURS.categories[categorie];
      const libelle = LIBELLE_LIEN[categorie];
      const slugs: readonly string[] =
        categorie === 'composant' || categorie === 'bloc' ? SLUGS_FAMILLES[categorie] : [];
      return {
        categorie,
        classe: classeCategorie(categorie),
        nom: LIBELLES_CATEGORIE[categorie].pluriel,
        compte: libelleCompte(compte),
        texte: DESCRIPTIONS_CATEGORIE[categorie],
        lien: compte > 0 && libelle ? { libelle, chemin: cheminCategorie(categorie) } : null,
        cases: slugs.flatMap((slug) => entrees.filter((e) => e.slug === slug)),
      };
    });
  });
}
