import { NomIcone } from '@shared/components/icone/icones';
import { Categorie, SEGMENT_CATEGORIE } from '@shared/models/taxonomie.model';

/** Icône (sprite Phosphor) de chaque famille du catalogue. */
export const ICONE_CATEGORIE: Readonly<Record<Categorie, NomIcone>> = {
  composant: 'squares-four',
  bloc: 'rows',
  template: 'browser',
  design: 'palette',
};

/** Classe de famille (.ngs-cat-*) qui pose la couleur du repère d'une catégorie. */
export function classeCategorie(categorie: Categorie): string {
  return `ngs-cat-${SEGMENT_CATEGORIE[categorie]}`;
}
