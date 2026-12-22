import { OptionSegment } from '@shared/components/choix-segment/choix-segment.component';
import { PieceVitrine } from '@shared/components/piece-vitrine/piece-vitrine.component';

/** Les trois thèmes de démonstration : un seul endroit pour leur nom (noms propres, non traduits). */
export const DESIGNS_ACCUEIL = ['planche', 'fleuve', 'laterite'] as const;
export type DesignAccueil = (typeof DESIGNS_ACCUEIL)[number];
export const DESIGN_PAR_DEFAUT: DesignAccueil = 'planche';
/** Design que « Douze tokens » fait apparaître jeton par jeton (maquette : Fleuve). */
export const DESIGN_TEMOIN: DesignAccueil = 'fleuve';

export const NOMS_DESIGNS: Readonly<Record<DesignAccueil, string>> = {
  planche: 'Planche',
  fleuve: 'Fleuve',
  laterite: 'Latérite',
};

export const OPTIONS_DESIGNS: readonly OptionSegment[] = DESIGNS_ACCUEIL.map((valeur) => ({
  valeur,
  libelle: NOMS_DESIGNS[valeur],
}));

export function estDesignAccueil(valeur: string): valeur is DesignAccueil {
  return DESIGNS_ACCUEIL.some((design) => design === valeur);
}

/**
 * Les trois pièces de la vitrine du hero (le faux site « Chez Awa »). Constantes plutôt que lues dans
 * l'index : le hero est le LCP, il ne dépend d'aucun chargement. Un test les compare au registre.
 */
export const PIECES_HERO = {
  navbar: { slug: 'navbar-restaurant', categorie: 'bloc', type: 'navbar' },
  hero: { slug: 'hero-restaurant', categorie: 'bloc', type: 'hero' },
  calendrier: { slug: 'calendrier', categorie: 'composant', type: 'calendrier' },
} as const satisfies Record<string, PieceVitrine>;

/**
 * Pièces de la planche de l'accueil, dans l'ordre d'affichage : la même grille uniforme que le catalogue
 * (ADR 0026). Douze, pour que la dernière rangée soit pleine à 1, 2, 3 et 4 colonnes. Le contenu vient du registre.
 */
export const SLUGS_PLANCHE: readonly string[] = [
  'calendrier',
  'interrupteur',
  'carte-sejour',
  'curseur',
  'sidebar-flottante',
  'nav-mobile-repliable',
  'questions-frequentes',
  'champ-email',
  'galerie-dome',
  'navbar-pilule',
  'galerie-accordeon',
  'carrousel-temoignages',
];

/** Ressources montrées dans le panneau de chaque famille (les templates ont leur propre vue). */
export const SLUGS_FAMILLES = {
  composant: ['interrupteur', 'curseur'],
  bloc: ['questions-frequentes'],
} as const;
