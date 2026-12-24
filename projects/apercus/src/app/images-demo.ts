/**
 * Images des scènes de démonstration (`registry/**\/demo/`, jamais livrées dans les zips).
 *
 * TEMPORAIRE (ADR 0021) : tant que le site n'a pas de photographies locales, les galeries et les blocs
 * d'image réutilisent les images externes des composants d'origine (picsum.photos et images.unsplash.com).
 * TODO : remplacer par des images locales (`public/images/`), puis passer `IMAGES_EXTERNES_ACTIVES` à
 * `false` ET retirer les hôtes de la directive `img-src` de `/apercu/*` dans `public/_headers`.
 * Retour en local en un geste : `IMAGES_EXTERNES_ACTIVES = false` (les huit illustrations SVG locales
 * reviennent) ; `npm run verifier:dist` refuse alors tout hôte tiers resté dans `dist/`.
 *
 * Seule source de vérité de ces adresses : aucune scène n'écrit d'URL elle-même. Fichier sans import, lu
 * aussi par `scripts/dist/verifier.ts`.
 */
export const IMAGES_EXTERNES_ACTIVES = true;

/** Hôtes tiers admis, et seulement en `img-src` de `/apercu/*`. picsum.photos redirige vers fastly.picsum.photos. */
export const HOTES_IMAGES_TEMPORAIRES: readonly string[] = [
  'picsum.photos',
  'fastly.picsum.photos',
  'images.unsplash.com',
];

export interface ImageDemo {
  readonly src: string;
  readonly alt: string;
}

export type CleImages =
  | 'galerie-roue'
  | 'galerie-accordeon'
  | 'galerie-dome'
  | 'mur-images'
  | 'media-extensible'
  | 'revelation-iris'
  | 'carrousel-temoignages'
  | 'hero-grille-defilante'
  | 'galerie-incurvee'
  | 'media-vers-detail'
  | 'texte-revele-cartes'
  | 'image-fendue-cartes'
  | 'trainee-images'
  | 'equipe-noms-ouverts'
  | 'badges-suspendus'
  | 'parcours-trace'
  | 'avant-apres-elastique'
  | 'billet-detachable'
  | 'bandeaux-biais'
  | 'temoignages-surligneur'
  | 'fonctionnalites-pile'
  | 'avatars-ressort'
  | 'navbar-ile'
  | 'hero-projecteur'
  | 'galerie-polaroids'
  | 'frise-annees'
  | 'hero-rideau'
  | 'chapitres-volet'
  | 'fonctionnalites-distribution'
  | 'fonctionnalites-orbite'
  | 'galerie-tunnel'
  | 'hero-vitrine'
  | 'manifeste-images'
  | 'galerie-persiennes'
  | 'navbar-marches'
  | 'temoignages-souffle'
  | 'equipe-coulisses'
  | 'liens-apercu'
  | 'cartes-a-jeter'
  | 'hero-decoupe'
  | 'galerie-zoom'
  | 'equipe-prenoms'
  | 'fonctionnalites-suivies'
  | 'appel-portes'
  | 'boutique-rayon'
  | 'connexion-volets'
  | 'portfolio-planches'
  | 'avatar-nouvelles'
  | 'hero-mots-images'
  | 'hero-diaporama'
  | 'fonctionnalites-dominos'
  | 'fonctionnalites-plateau'
  | 'temoignages-prisme'
  | 'equipe-ronde'
  | 'galerie-grille-souple'
  | 'galerie-livre'
  | 'couches-eclatees'
  | 'newsletter-tampon';

const PHOTO = (numero: number): string => `Photographie de démonstration ${numero}`;

function picsum(id: number, largeur: number, hauteur: number): string {
  return `https://picsum.photos/id/${id}/${largeur}/${hauteur}`;
}

function unsplash(photo: string): string {
  return `https://images.unsplash.com/photo-${photo}?q=80&w=774&auto=format&fit=crop`;
}

function portraitsLocaux(): readonly ImageDemo[] {
  return ['moussa', 'cheikh', 'aminata', 'ibrahima', 'khady', 'fatou'].map((nom) => ({
    src: `images/portrait-${nom}.svg`,
    alt: `Portrait illustré de ${nom} (personnage fictif)`,
  }));
}

/** Ordre : Moussa, Cheikh, Aminata, Ibrahima, Khady, Fatou (même ordre que la démo). */
const PORTRAITS_UNSPLASH: readonly string[] = [
  '1507003211169-0a1dd7228f2d',
  '1500648767791-00dcc994a43e',
  '1580489944761-15a19d654956',
  '1472099645785-5658abf4ff4e',
  '1494790108377-be9c29b29330',
  '1544005313-94ddf0286df2',
];

/** Ordre : Awa, Cheikh, Fatou, Ibrahima, Mariama, Ousmane, Khady, Moussa (même ordre que la démo). */
const PORTRAITS_BADGES: readonly string[] = [
  '1494790108377-be9c29b29330',
  '1500648767791-00dcc994a43e',
  '1580489944761-15a19d654956',
  '1506794778202-cad84cf45f1d',
  '1438761681033-6461ffad8d80',
  '1507003211169-0a1dd7228f2d',
  '1544005313-94ddf0286df2',
  '1472099645785-5658abf4ff4e',
];

function portraitsExternes(photos: readonly string[]): readonly ImageDemo[] {
  return photos.map((photo) => ({
    src: `https://images.unsplash.com/photo-${photo}?q=80&w=600&h=800&auto=format&fit=crop&crop=faces`,
    alt: "Portrait d'illustration (photo libre de droits, personnage fictif)",
  }));
}

function externes(adresses: readonly string[]): readonly ImageDemo[] {
  return adresses.map((src, i) => ({ src, alt: PHOTO(i + 1) }));
}

const EXTERNES: Readonly<Record<CleImages, readonly ImageDemo[]>> = {
  'galerie-roue': externes(
    [1011, 1016, 1020, 1024, 1025, 1035, 1036].map((id) => picsum(id, 800, 1000)),
  ),
  'galerie-accordeon': externes([1015, 1018, 1039, 1043, 1044].map((id) => picsum(id, 900, 1200))),
  'galerie-dome': externes(
    [
      '1755331039789-7e5680e26e8f',
      '1755569309049-98410b94f66d',
      '1755497595318-7e5e3523854f',
      '1755353985163-c2a0fe5ac3d8',
      '1745965976680-d00be7dc0377',
      '1752588975228-21f44630bb3c',
    ].map(unsplash),
  ),
  'mur-images': externes(
    [1015, 1016, 1018, 1019, 1036, 1039, 1043, 1044].map((id) => picsum(id, 800, 520)),
  ),
  'media-extensible': externes([picsum(1043, 1600, 900)]),
  'revelation-iris': externes([picsum(1018, 1920, 1080)]),
  'media-vers-detail': externes([picsum(1043, 1920, 1280)]),
  'texte-revele-cartes': externes(
    [1011, 1016, 1019, 1025, 1036, 1024].map((id) => picsum(id, 800, 1000)),
  ),
  'image-fendue-cartes': externes([picsum(1015, 1920, 1200)]),
  'trainee-images': externes(
    [1011, 1016, 1025, 1035, 1039, 1043, 1024, 1036].map((id) => picsum(id, 480, 600)),
  ),
  'hero-grille-defilante': externes(
    [
      '1755331039789-7e5680e26e8f',
      '1755569309049-98410b94f66d',
      '1755497595318-7e5e3523854f',
      '1755353985163-c2a0fe5ac3d8',
      '1745965976680-d00be7dc0377',
      '1752588975228-21f44630bb3c',
    ].map(unsplash),
  ),
  'galerie-incurvee': externes([
    ...[
      '1755331039789-7e5680e26e8f',
      '1755569309049-98410b94f66d',
      '1755497595318-7e5e3523854f',
      '1755353985163-c2a0fe5ac3d8',
      '1745965976680-d00be7dc0377',
      '1752588975228-21f44630bb3c',
    ].map(unsplash),
    picsum(1043, 1000, 800),
    picsum(1018, 1000, 800),
  ]),
  // Portraits illustrés et fictifs, créés pour NgShelf : jamais d'hôte tiers, quel que soit l'interrupteur.
  'carrousel-temoignages': portraitsExternes(PORTRAITS_UNSPLASH),
  'equipe-noms-ouverts': portraitsExternes(PORTRAITS_UNSPLASH),
  'badges-suspendus': portraitsExternes(PORTRAITS_BADGES),
  'parcours-trace': externes([425, 766, 1060, 431].map((id) => picsum(id, 960, 600))),
  'avant-apres-elastique': externes([
    `${picsum(1039, 1920, 1080)}?grayscale&blur=1`,
    picsum(1039, 1920, 1080),
  ]),
  'billet-detachable': externes([picsum(158, 1600, 1000)]),
  'bandeaux-biais': externes([425, 1060, 431].map((id) => picsum(id, 480, 260))),
  'navbar-ile': externes([1018, 1043, 235].map((id) => picsum(id, 1600, 800))),
  'hero-projecteur': externes([picsum(870, 1920, 1200)]),
  'galerie-polaroids': externes(
    [1015, 29, 1039, 1036, 640, 1044, 1016, 870].map((id) => picsum(id, 600, 600)),
  ),
  'frise-annees': externes([527, 342, 1044, 490].map((id) => picsum(id, 1000, 750))),
  'hero-rideau': externes([picsum(1039, 1920, 1200)]),
  'chapitres-volet': externes([
    picsum(1018, 1920, 1200),
    picsum(1036, 1920, 1200),
    picsum(1016, 1920, 1200),
    picsum(1011, 1920, 1200),
  ]),
  'fonctionnalites-distribution': externes([
    picsum(1043, 800, 900),
    picsum(1036, 800, 900),
    picsum(1015, 800, 900),
    picsum(1011, 800, 900),
  ]),
  'fonctionnalites-orbite': externes([
    picsum(1039, 400, 400),
    picsum(1011, 400, 400),
    picsum(1036, 400, 400),
    picsum(1015, 400, 400),
    picsum(1025, 400, 400),
    picsum(1016, 400, 400),
  ]),
  'galerie-tunnel': externes([
    picsum(1015, 900, 675),
    picsum(1036, 900, 675),
    picsum(1018, 900, 675),
    picsum(1016, 900, 675),
    picsum(1039, 900, 675),
    picsum(1043, 900, 675),
    picsum(1044, 900, 675),
    picsum(1019, 900, 675),
  ]),
  'hero-vitrine': externes([
    picsum(1015, 1920, 1200),
    picsum(1036, 1920, 1200),
    picsum(1016, 1920, 1200),
    picsum(1044, 1920, 1200),
  ]),
  'manifeste-images': externes([
    picsum(1039, 480, 300),
    picsum(1011, 480, 300),
    picsum(431, 480, 300),
    picsum(1044, 480, 300),
  ]),
  'galerie-persiennes': externes([
    picsum(1018, 1600, 1000),
    picsum(1036, 1600, 1000),
    picsum(1015, 1600, 1000),
    picsum(1016, 1600, 1000),
  ]),
  'navbar-marches': externes([
    picsum(1011, 900, 1100),
    picsum(1015, 900, 1100),
    picsum(1039, 900, 1100),
    picsum(1036, 900, 1100),
  ]),
  'temoignages-souffle': portraitsExternes(PORTRAITS_UNSPLASH),
  'liens-apercu': externes([1011, 1036, 1018, 1015].map((id) => picsum(id, 700, 875))),
  'cartes-a-jeter': externes([1018, 1015, 1039, 1043, 1036].map((id) => picsum(id, 800, 1000))),
  'hero-decoupe': externes([picsum(1018, 2000, 1300)]),
  'galerie-zoom': externes(
    [1015, 1018, 1036, 1039, 1016, 1043, 1044].map((id) =>
      picsum(id, id === 1015 ? 2000 : 900, id === 1015 ? 1250 : 700),
    ),
  ),
  'equipe-prenoms': portraitsExternes(PORTRAITS_BADGES),
  'fonctionnalites-suivies': externes([425, 766, 1060, 431].map((id) => picsum(id, 1200, 1300))),
  'appel-portes': externes([picsum(1043, 1920, 1200)]),
  'boutique-rayon': externes([429, 312, 674, 766, 1080, 225].map((id) => picsum(id, 700, 800))),
  'connexion-volets': externes([picsum(1015, 1400, 1800)]),
  'portfolio-planches': externes([1081, 1031, 1048, 1067].map((id) => picsum(id, 1600, 1100))),
  'equipe-coulisses': portraitsExternes(PORTRAITS_BADGES),
  'avatars-ressort': portraitsExternes(PORTRAITS_BADGES),
  'temoignages-surligneur': portraitsExternes(PORTRAITS_UNSPLASH),
  'fonctionnalites-pile': externes([1018, 1044, 1036, 870].map((id) => picsum(id, 1400, 1000))),
  'avatar-nouvelles': [
    ...portraitsExternes(PORTRAITS_BADGES.slice(0, 3)),
    ...externes(
      [1036, 1080, 452, 1018, 312, 1048, 1015, 30, 1067].map((id) => picsum(id, 500, 500)),
    ),
  ],
  'hero-mots-images': externes([514, 1031, 1018].map((id) => picsum(id, 900, 600))),
  'hero-diaporama': externes([1036, 1018, 1015].map((id) => picsum(id, 2000, 1300))),
  'fonctionnalites-dominos': externes([1071, 30].map((id) => picsum(id, 1300, 900))),
  'fonctionnalites-plateau': externes([152, 1080, 312, 1018].map((id) => picsum(id, 1800, 1200))),
  'temoignages-prisme': portraitsExternes(PORTRAITS_BADGES),
  'equipe-ronde': portraitsExternes(PORTRAITS_BADGES),
  'galerie-grille-souple': externes(
    [30, 106, 403, 1048, 24, 452, 1082, 514, 1070].map((id) => picsum(id, 1100, 900)),
  ),
  'galerie-livre': externes(
    [1018, 514, 1036, 1011, 1015, 1031, 360, 1070].map((id) => picsum(id, 900, 1200)),
  ),
  'couches-eclatees': externes([1080, 766].map((id) => picsum(id, 900, 900))),
  'newsletter-tampon': externes([1011].map((id) => picsum(id, 1400, 1000))),
};

const ILLUSTRATIONS: Readonly<Record<string, string>> = {
  'aube-ocre': 'un soleil pâle sur des reliefs ocre',
  'rose-poudre': 'un ciel rose au-dessus de collines framboise',
  'foret-verte': 'une lune claire sur des crêtes vert sombre',
  'nuit-bleue': 'une lune sur des reliefs bleu nuit',
  'or-chaud': 'un grand soleil doré sur des terres brunes',
  'ciel-clair': 'un ciel pâle au-dessus de collines bleues',
  crepuscule: 'un soleil orangé sur des crêtes violettes',
  'vert-profond': 'une lune pâle sur des reliefs vert très sombre',
};

function locales(noms: readonly string[]): readonly ImageDemo[] {
  return noms.map((nom) => ({
    src: `images/${nom}.svg`,
    alt: `Illustration abstraite : ${ILLUSTRATIONS[nom]}.`,
  }));
}

const HUIT = [
  'aube-ocre',
  'rose-poudre',
  'foret-verte',
  'nuit-bleue',
  'or-chaud',
  'ciel-clair',
  'crepuscule',
  'vert-profond',
];

const LOCALES: Readonly<Record<CleImages, readonly ImageDemo[]>> = {
  'galerie-roue': locales([
    'aube-ocre',
    'rose-poudre',
    'foret-verte',
    'nuit-bleue',
    'crepuscule',
    'ciel-clair',
    'or-chaud',
  ]),
  'galerie-accordeon': locales([
    'aube-ocre',
    'rose-poudre',
    'foret-verte',
    'nuit-bleue',
    'or-chaud',
  ]),
  'galerie-dome': locales(HUIT),
  'mur-images': locales(HUIT),
  'media-extensible': locales(['or-chaud']),
  'revelation-iris': locales(['crepuscule']),
  'media-vers-detail': locales(['nuit-bleue']),
  'texte-revele-cartes': locales([
    'aube-ocre',
    'rose-poudre',
    'foret-verte',
    'nuit-bleue',
    'or-chaud',
    'crepuscule',
  ]),
  'image-fendue-cartes': locales(['foret-verte']),
  'trainee-images': locales(HUIT),
  'hero-grille-defilante': locales(HUIT),
  'galerie-incurvee': locales(HUIT),
  'carrousel-temoignages': portraitsLocaux(),
  'equipe-noms-ouverts': portraitsLocaux(),
  'parcours-trace': locales(['aube-ocre', 'foret-verte', 'nuit-bleue', 'or-chaud']),
  'avant-apres-elastique': locales(['nuit-bleue', 'aube-ocre']),
  'billet-detachable': locales(['crepuscule']),
  'bandeaux-biais': locales(['aube-ocre', 'rose-poudre', 'or-chaud']),
  'navbar-ile': locales(['foret-verte', 'nuit-bleue', 'ciel-clair']),
  'hero-projecteur': locales(['crepuscule']),
  'galerie-polaroids': locales([
    'foret-verte',
    'ciel-clair',
    'vert-profond',
    'nuit-bleue',
    'rose-poudre',
    'aube-ocre',
    'or-chaud',
    'crepuscule',
  ]),
  'frise-annees': locales(['aube-ocre', 'nuit-bleue', 'foret-verte', 'or-chaud']),
  'hero-rideau': locales(['foret-verte']),
  'chapitres-volet': locales(['foret-verte', 'nuit-bleue', 'or-chaud', 'ciel-clair']),
  'fonctionnalites-distribution': locales(['foret-verte', 'ciel-clair', 'nuit-bleue', 'or-chaud']),
  'fonctionnalites-orbite': locales([
    'foret-verte',
    'ciel-clair',
    'nuit-bleue',
    'vert-profond',
    'rose-poudre',
    'or-chaud',
  ]),
  'galerie-tunnel': locales(HUIT),
  'hero-vitrine': locales(['foret-verte', 'nuit-bleue', 'or-chaud', 'ciel-clair']),
  'manifeste-images': locales(['foret-verte', 'ciel-clair', 'or-chaud', 'nuit-bleue']),
  'galerie-persiennes': locales(['foret-verte', 'nuit-bleue', 'ciel-clair', 'or-chaud']),
  'navbar-marches': locales(['ciel-clair', 'foret-verte', 'vert-profond', 'nuit-bleue']),
  'temoignages-souffle': portraitsLocaux(),
  'liens-apercu': locales(['foret-verte', 'nuit-bleue', 'ciel-clair', 'crepuscule']),
  'cartes-a-jeter': locales(['foret-verte', 'nuit-bleue', 'ciel-clair', 'crepuscule', 'or-chaud']),
  'hero-decoupe': locales(['foret-verte']),
  'galerie-zoom': locales(HUIT).slice(0, 7),
  'equipe-prenoms': [...portraitsLocaux(), ...portraitsLocaux().slice(0, 2)],
  'fonctionnalites-suivies': locales(['aube-ocre', 'foret-verte', 'nuit-bleue', 'or-chaud']),
  'appel-portes': locales(['crepuscule']),
  'boutique-rayon': locales(HUIT).slice(0, 6),
  'connexion-volets': locales(['nuit-bleue']),
  'portfolio-planches': locales(['foret-verte', 'nuit-bleue', 'ciel-clair', 'crepuscule']),
  'equipe-coulisses': [...portraitsLocaux(), ...portraitsLocaux().slice(0, 2)],
  'avatars-ressort': [...portraitsLocaux(), ...portraitsLocaux().slice(0, 2)],
  'temoignages-surligneur': portraitsLocaux(),
  'fonctionnalites-pile': locales(['foret-verte', 'ciel-clair', 'nuit-bleue', 'crepuscule']),
  'badges-suspendus': [...portraitsLocaux(), ...portraitsLocaux()].slice(0, 8),
  'avatar-nouvelles': [
    ...portraitsLocaux().slice(0, 3),
    ...locales(HUIT),
    ...locales(['aube-ocre']),
  ],
  'hero-mots-images': locales(['or-chaud', 'aube-ocre', 'foret-verte']),
  'hero-diaporama': locales(['nuit-bleue', 'foret-verte', 'ciel-clair']),
  'fonctionnalites-dominos': locales(['or-chaud', 'aube-ocre']),
  'fonctionnalites-plateau': locales(['foret-verte', 'rose-poudre', 'or-chaud', 'nuit-bleue']),
  'temoignages-prisme': portraitsLocaux(),
  'equipe-ronde': portraitsLocaux(),
  'galerie-grille-souple': [...locales(HUIT), ...locales(['aube-ocre'])],
  'galerie-livre': locales(HUIT),
  'couches-eclatees': locales(['aube-ocre', 'or-chaud']),
  'newsletter-tampon': locales(['ciel-clair']),
};

/** Images de la scène `cle` : externes tant que le retour au local n'est pas fait. */
export function imagesDemo(cle: CleImages): readonly ImageDemo[] {
  return IMAGES_EXTERNES_ACTIVES ? EXTERNES[cle] : LOCALES[cle];
}
