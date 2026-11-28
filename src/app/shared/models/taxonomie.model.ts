/**
 * Taxonomie du catalogue (ADR 0004). Les libellés affichés sont dans core/i18n/textes.fr.ts.
 * Une valeur hors de ces listes ne compile pas : c'est ce qui empêche le catalogue de se fragmenter.
 */

/** Catégorie telle qu'écrite dans les métadonnées d'une ressource. */
export const CATEGORIES = ['composant', 'bloc', 'template', 'design'] as const;
export type Categorie = (typeof CATEGORIES)[number];

/** Catégorie telle qu'écrite dans l'URL (/composants, /blocs/navbar…). */
export const SEGMENT_CATEGORIE = {
  composant: 'composants',
  bloc: 'blocs',
  template: 'templates',
  design: 'designs',
} as const satisfies Record<Categorie, string>;
export type SegmentCategorie = (typeof SEGMENT_CATEGORIE)[Categorie];

/** Catégories qui contiennent des ressources typées (un design n'a pas de type). */
export type CategorieTypee = Exclude<Categorie, 'design'>;

export const CATEGORIES_TYPEES = [
  'composant',
  'bloc',
  'template',
] as const satisfies readonly CategorieTypee[];

export const TYPES_PAR_CATEGORIE = {
  composant: [
    'bouton',
    'champ',
    'selection',
    'case-a-cocher',
    'interrupteur',
    'badge',
    'avatar',
    'carte',
    'modale',
    'tiroir',
    'menu-deroulant',
    'onglets',
    'accordeon',
    'infobulle',
    'notification',
    'alerte',
    'tableau',
    'pagination',
    'fil-d-ariane',
    'calendrier',
    'chargement',
    'etapes',
    'navigation-mobile',
  ],
  bloc: [
    'navbar',
    'footer',
    'hero',
    'fonctionnalites',
    'pricing',
    'temoignages',
    'faq',
    'appel-a-l-action',
    'formulaire',
    'equipe',
    'statistiques',
    'galerie',
    'logos',
    'newsletter',
    'section-contenu',
  ],
  template: [
    'landing',
    'vitrine',
    'tableau-de-bord',
    'authentification',
    'blog',
    'portfolio',
    'boutique',
    'page-erreur',
  ],
} as const satisfies Record<CategorieTypee, readonly string[]>;

export type TypeComposant = (typeof TYPES_PAR_CATEGORIE.composant)[number];
export type TypeBloc = (typeof TYPES_PAR_CATEGORIE.bloc)[number];
export type TypeTemplate = (typeof TYPES_PAR_CATEGORIE.template)[number];
export type TypeRessource = TypeComposant | TypeBloc | TypeTemplate;

/** Secteur : « pour quel métier le contenu de démo est pensé » (jamais « thème », réservé au clair / sombre). */
export const SECTEURS = [
  'voyage',
  'restaurant',
  'transport',
  'sante',
  'immobilier',
  'education',
  'commerce',
  'finance',
  'evenementiel',
  'beaute-bien-etre',
  'sport',
  'saas',
  'associatif',
  'creatif',
] as const;
export type Secteur = (typeof SECTEURS)[number];

/**
 * Taille de rendu de l'aperçu d'une case, en pixels (largeur × hauteur de l'iframe, marge de 16 px comprise) :
 * l'aperçu est mis à l'échelle pour tenir en entier, centré, dans la zone au rapport commun des cases (ADR 0026).
 */
export interface ApercuCase {
  readonly largeur: number;
  readonly hauteur: number;
}
/** Bornes acceptées pour `apercuCase` : au-dessous, un aperçu illisible ; au-dessus, une case démesurée. */
export const BORNES_APERCU_CASE = { min: 240, max: 1600 } as const;

/**
 * Rendus nommés de l'aperçu d'une case (ADR 0027). `grand-ecran` : les ressources larges (galeries, heros,
 * blocs pleine largeur) sont rendues comme sur un écran de bureau, pour qu'on voie leur disposition large
 * complète, puis mises à l'échelle pour tenir dans la case.
 */
export const RENDUS_APERCU = ['grand-ecran'] as const;
export type RenduApercu = (typeof RENDUS_APERCU)[number];

/**
 * Taille de l'iframe de chaque rendu nommé. Grand écran : 1440 px de large (seuil des grands écrans du
 * site) et 1080 px de haut, soit le rapport 4 / 3 de la zone d'aperçu des cases (`--ratio-case`, ADR 0026) :
 * la composition remplit la case sans bande, et un bloc plus bas que 1080 px y est centré.
 */
export const DIMENSIONS_RENDU: Readonly<Record<RenduApercu, ApercuCase>> = {
  'grand-ecran': { largeur: 1440, hauteur: 1080 },
};
