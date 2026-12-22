import { Component } from '@angular/core';
import { LIBELLES_CATEGORIE } from '@core/i18n/textes.fr';
import { TEXTES_FICHE } from '@core/i18n/textes-fiche';
import { TEXTES_APROPOS } from '@core/i18n/textes-apropos';
import { COMPTEURS } from '@core/registre/registre.donnees';
import { TOKENS_CONTRAT } from '@shared/livraison/livraison';
import { CATEGORIES } from '@shared/models/taxonomie.model';
import { classeCategorie } from '@shared/utils/taxonomie-affichage';

/** Versions du code : Tailwind et CSS (ADR 0002). */
const NOMBRE_VERSIONS = 2;
/** Aucun compte à créer : la valeur est une promesse du produit, pas une mesure. */
const NOMBRE_COMPTES = 0;

/**
 * « Le catalogue aujourd'hui » : mosaïque de tuiles dont toutes les valeurs viennent du registre et du
 * contrat (jamais de chiffre inventé) : nombre de ressources et leur répartition par famille (compteurs
 * générés, en barres : la tuile garde la même hauteur quoi que soit le nombre de ressources), les 12 tokens du contrat. Les nombres sont écrits dans le HTML ; la page les fait monter depuis 0 quand elle anime.
 */
@Component({
  selector: 'app-chiffres-a-propos',
  templateUrl: './chiffres-a-propos.component.html',
})
export class ChiffresAProposComponent {
  protected readonly t = TEXTES_APROPOS;
  protected readonly versions = TEXTES_FICHE.code;
  protected readonly compte = {
    ressources: COMPTEURS.total,
    tokens: TOKENS_CONTRAT.length,
    versions: NOMBRE_VERSIONS,
    comptes: NOMBRE_COMPTES,
  };
  protected readonly jetons = TOKENS_CONTRAT.map((nom) => nom.replace('--ngs-', ''));

  /**
   * Répartition par famille : une ligne par famille non vide (trois au plus), avec une barre proportionnelle.
   * La hauteur de la tuile ne dépend donc pas du nombre de ressources, qui peut grandir sans la déformer.
   */
  protected readonly repartition = CATEGORIES.filter((c) => COMPTEURS.categories[c] > 0).map(
    (c) => ({
      classe: classeCategorie(c),
      libelle: LIBELLES_CATEGORIE[c].pluriel,
      nombre: COMPTEURS.categories[c],
      part: `${Math.round((COMPTEURS.categories[c] / COMPTEURS.total) * 100)}%`,
    }),
  );
}
