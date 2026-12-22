import { EntreeIndex } from '@shared/models/index-catalogue.model';
import { Categorie, SEGMENT_CATEGORIE, TypeRessource } from '@shared/models/taxonomie.model';

/** Chemins du site (ADR 0004 décision 3) : la seule fabrique d'URL du catalogue. */

export function cheminCategorie(categorie: Categorie): string {
  return `/${SEGMENT_CATEGORIE[categorie]}`;
}

export function cheminType(categorie: Categorie, type: TypeRessource): string {
  return `${cheminCategorie(categorie)}/${type}`;
}

/** Chemin de la fiche d'une ressource : /<categorie>/<type>/<slug>. */
export function cheminRessource(categorie: Categorie, type: TypeRessource, slug: string): string {
  return `/${SEGMENT_CATEGORIE[categorie]}/${type}/${slug}`;
}

/** Chemin de la fiche d'une entrée de l'index. */
export function cheminFiche(entree: EntreeIndex): string {
  return cheminRessource(entree.categorie, entree.type, entree.slug);
}

/** Catégorie correspondant à un segment d'URL (« composants » donne « composant »), sinon undefined. */
export function categorieDepuisSegment(segment: string | undefined): Categorie | undefined {
  return (Object.keys(SEGMENT_CATEGORIE) as Categorie[]).find(
    (c) => SEGMENT_CATEGORIE[c] === segment,
  );
}
