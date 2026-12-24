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
  navbar: { slug: 'navbar-restaurant', categorie: 'composant', type: 'barre-navigation' },
  hero: { slug: 'hero-restaurant', categorie: 'bloc', type: 'hero' },
  calendrier: { slug: 'calendrier', categorie: 'composant', type: 'calendrier' },
} as const satisfies Record<string, PieceVitrine>;

/**
 * Tailles de rendu des pièces du hero (px). Les rapports des scènes sont dans accueil.css
 * (`--hero-ratio-*`), pour être justes dès le HTML prérendu.
 */
export const RENDUS_HERO = {
  large: { navbar: { largeur: 1040, hauteur: 128 }, hero: { largeur: 1040, hauteur: 648 } },
  telephone: { navbar: { largeur: 520, hauteur: 128 }, hero: { largeur: 520, hauteur: 727 } },
} as const;
export const RENDU_CALENDRIER = { largeur: 360, hauteur: 436 } as const;

/**
 * Pièces de la planche de l'accueil, dans l'ordre d'affichage : la même grille uniforme que le catalogue
 * (ADR 0026). Douze, pour que la dernière rangée soit pleine à 1, 2, 3 et 4 colonnes. Le contenu vient du registre.
 * Les blocs d'abord (neuf), puis trois composants : ceux que cite la phrase d'aide (basculer, choisir une date, glisser).
 */
export const SLUGS_PLANCHE: readonly string[] = [
  'galerie-dome',
  'media-vers-detail',
  'titre-geant-logos',
  'carrousel-temoignages',
  'mur-images',
  'galerie-accordeon',
  'galerie-roue',
  'hero-grille-defilante',
  'questions-frequentes',
  'calendrier',
  'interrupteur',
  'curseur',
];

/** Ressources montrées dans le panneau de chaque famille. */
export const SLUGS_FAMILLES = {
  composant: ['interrupteur', 'curseur'],
  bloc: ['galerie-accordeon', 'questions-frequentes'],
  template: ['connexion-volets', 'portfolio-planches'],
} as const;
