import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  input,
  model,
  output,
} from '@angular/core';

export type IconeNav =
  | 'accueil'
  | 'boite'
  | 'cloche'
  | 'couches'
  | 'plus'
  | 'ciseaux'
  | 'recadrer'
  | 'baguette'
  | 'texte'
  | 'musique'
  | 'vitesse'
  | 'dupliquer'
  | 'annuler'
  | 'partager'
  | 'signet'
  | 'corbeille'
  | 'recherche'
  | 'profil'
  | 'calendrier'
  | 'note'
  | 'photo';

export interface OngletNav {
  readonly libelle: string;
  readonly icone: IconeNav;
  /** Nombre affiché en pastille ; 0 ou absent : pas de pastille. */
  readonly badge?: number;
}

/** Outil proposé dans le panneau que déploie le bouton « + ». */
export interface OutilNav {
  readonly libelle: string;
  readonly icone: IconeNav;
}

interface ElementOnglet extends OngletNav {
  readonly index: number;
  readonly trace: string;
  readonly badgeTexte: string;
  /** Nom annoncé : le libellé, et le nombre de la pastille s'il y en a une. */
  readonly etiquette: string;
}

interface ElementOutil extends OutilNav {
  readonly index: number;
  readonly trace: string;
}

/** Icônes au trait, 24 × 24 (dessinées pour NgShelf, MIT). */
const ICONES: Readonly<Record<IconeNav, string>> = {
  accueil: 'M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z',
  boite: 'M4 13l2-7h12l2 7v6H4zM4 13h5a3 3 0 0 0 6 0h5',
  cloche: 'M6 16v-5a6 6 0 0 1 12 0v5l2 2H4zM10 21h4',
  couches: 'M12 3l9 5-9 5-9-5zM3 13l9 5 9-5',
  plus: 'M12 5v14M5 12h14',
  ciseaux:
    'M6 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6 21a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM8.5 7.5 20 19M8.5 16.5 20 5',
  recadrer: 'M7 3v14h14M3 7h14v14',
  baguette: 'M5 19 15 9M15 9l3 3M18 3v3M16.5 4.5h3M6 3v2M5 4h2',
  texte: 'M3 19l5-13 5 13M5 14h6M15 19v-6a3 3 0 0 1 6 0v6M15 16h6',
  musique: 'M9 18V5l10-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM19 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0z',
  vitesse: 'M4 18a8 8 0 1 1 16 0M12 18l4-6',
  dupliquer: 'M8 8h12v12H8zM4 16V4h12',
  annuler: 'M9 6 4 11l5 5M4 11h10a6 6 0 0 1 0 10h-3',
  partager: 'M12 15V3M8 7l4-4 4 4M5 12v8h14v-8',
  signet: 'M6 3h12v18l-6-4-6 4z',
  corbeille: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13',
  recherche: 'M11 4a7 7 0 1 1 0 14 7 7 0 0 1 0-14zM20 20l-4-4',
  profil: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0',
  calendrier: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',
  note: 'M4 20h4L19 9l-4-4L4 16zM14 6l4 4',
  photo: 'M4 8h3l2-3h6l2 3h3v11H4zM12 17a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z',
};

/** Au-delà, la pastille affiche « 99+ ». */
const BADGE_MAX = 99;

let compteur = 0;

function elementOnglet(onglet: OngletNav, index: number): ElementOnglet {
  const badge = onglet.badge ?? 0;
  const badgeTexte = badge > BADGE_MAX ? `${BADGE_MAX}+` : String(badge);
  return {
    ...onglet,
    index,
    trace: ICONES[onglet.icone],
    badgeTexte,
    etiquette: badge > 0 ? `${onglet.libelle} : ${badgeTexte}` : onglet.libelle,
  };
}

function elementOutil(outil: OutilNav, index: number): ElementOutil {
  return { ...outil, index, trace: ICONES[outil.icone] };
}

/**
 * Barre de navigation du bas en pilule sombre (couleurs inversées du design) avec un bouton « + » à droite.
 * Le bouton « + » remplace la barre par une grille d'outils (Échap referme) ; `outil` émet l'index choisi.
 */
@Component({
  selector: 'ngs-nav-mobile-outils',
  templateUrl: './nav-mobile-outils.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NavMobileOutilsComponent {
  readonly onglets = input.required<readonly OngletNav[]>();
  /** Outils du panneau : { libelle, icone }. */
  readonly outils = input.required<readonly OutilNav[]>();
  /** Index de l'onglet actif. */
  readonly actif = model(0);
  /** Panneau d'outils ouvert. */
  readonly ouvert = model(false);
  /** Nombre de colonnes de la grille d'outils. */
  readonly colonnes = input(4);
  /** Nom de la navigation pour les lecteurs d'écran. */
  readonly libelle = input('Navigation principale');
  /** Noms du bouton « + » selon qu'il ouvre ou ferme le panneau. */
  readonly libelleOuvrir = input('Ouvrir les outils');
  readonly libelleFermer = input('Fermer');
  /** Nom du panneau pour les lecteurs d'écran. */
  readonly libelleOutils = input('Outils');
  /** true : la barre est fixée en bas de l'écran (sinon elle reste à sa place dans la page). */
  readonly fixe = input(false, { transform: booleanAttribute });
  /** false : changements sans animation (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });
  /** Index de l'outil choisi dans le panneau. */
  readonly outil = output<number>();

  protected readonly idPanneau = 'ngs-nav-mobile-outils-' + compteur++;
  protected readonly elements = computed(() => this.onglets().map(elementOnglet));
  protected readonly elementsOutils = computed(() => this.outils().map(elementOutil));
  protected readonly nombre = computed(() => Math.max(1, this.onglets().length));
  protected readonly indexActif = computed(() =>
    Math.min(Math.max(0, Math.round(this.actif())), this.nombre() - 1),
  );
  protected readonly etiquetteDeclencheur = computed(() =>
    this.ouvert() ? this.libelleFermer() : this.libelleOuvrir(),
  );

  protected choisir(index: number): void {
    this.actif.set(index);
  }

  protected basculer(): void {
    this.ouvert.update((ouvert) => !ouvert);
  }

  protected fermer(): void {
    this.ouvert.set(false);
  }

  protected choisirOutil(index: number): void {
    this.outil.emit(index);
    this.ouvert.set(false);
  }
}
