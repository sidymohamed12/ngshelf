import { cheminCategorie, cheminType } from '@core/registre/chemins';
import { FiltresCatalogue, categorieDuType } from '@core/registre/filtres';

/** Page de l'explorateur global : les seules URL dont le canonique n'est pas leur propre chemin. */
export const CHEMIN_CATALOGUE = '/catalogue';

/**
 * Canonique d'une page de liste (ADR 0012, décision 3). Une page de chemin (`/blocs`, `/blocs/navbar`)
 * est son propre canonique, paramètres exclus. `/catalogue?c=blocs` montre la même chose que `/blocs` :
 * son canonique est ce chemin, prérendu et indexé, et la page reste `noindex`. Quand les filtres ne
 * décrivent aucune page de chemin, le canonique reste `/catalogue`. `q`, `tri` et les options ne
 * changent pas la page de chemin visée.
 */
export function cheminCanonique(chemin: string, filtres: FiltresCatalogue): string {
  if (chemin !== CHEMIN_CATALOGUE) return chemin;
  const { categorie, types } = filtres;
  if (types.length === 1) {
    const categorieDuTypeUnique = categorieDuType(types[0]);
    if (categorieDuTypeUnique) return cheminType(categorieDuTypeUnique, types[0]);
  }
  if (types.length === 0 && categorie !== null) {
    return cheminCategorie(categorie);
  }
  return CHEMIN_CATALOGUE;
}
