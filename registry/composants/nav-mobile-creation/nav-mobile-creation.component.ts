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
  | 'calendrier'
  | 'pile'
  | 'profil'
  | 'dossier'
  | 'plus'
  | 'note'
  | 'liste'
  | 'photo'
  | 'scan'
  | 'voix'
  | 'croquis'
  | 'accueil'
  | 'recherche';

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
  calendrier: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',
  pile: 'M4 8l8-4 8 4-8 4zM4 12l8 4 8-4M4 16l8 4 8-4',
  profil: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0',
  dossier: 'M3 6h6l2 2h10v11H3z',
  plus: 'M12 5v14M5 12h14',
  note: 'M4 20h4L19 9l-4-4L4 16zM14 6l4 4',
  liste: 'M4 6l2 2 3-3M12 7h8M4 14l2 2 3-3M12 15h8',
  photo: 'M4 8h3l2-3h6l2 3h3v11H4zM12 17a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z',
  scan: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5M8 12h8',
  voix: 'M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM6 11a6 6 0 0 0 12 0M12 17v4',
  croquis: 'M3 17c3-8 5-8 7-3s4 3 6-3 3-3 5-2',
  accueil: 'M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z',
  recherche: 'M11 4a7 7 0 1 1 0 14 7 7 0 0 1 0-14zM20 20l-4-4',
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
 * Barre de navigation du bas en pilule claire, avec un bouton « + » à droite.
 * Le bouton « + » remplace la barre par une grille d'outils (Échap referme) ; `outil` émet l'index choisi.
 */
@Component({
  selector: 'ngs-nav-mobile-creation',
  templateUrl: './nav-mobile-creation.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NavMobileCreationComponent {
  readonly onglets = input.required<readonly OngletNav[]>();
  /** Outils du panneau : { libelle, icone }. */
  readonly outils = input.required<readonly OutilNav[]>();
  /** Index de l'onglet actif. */
  readonly actif = model(0);
  /** Panneau d'outils ouvert. */
  readonly ouvert = model(false);
  /** Nombre de colonnes de la grille d'outils. */
  readonly colonnes = input(3);
  /** Nom de la navigation pour les lecteurs d'écran. */
  readonly libelle = input('Navigation principale');
  /** Noms du bouton « + » selon qu'il ouvre ou ferme le panneau. */
  readonly libelleOuvrir = input('Créer');
  readonly libelleFermer = input('Fermer');
  /** Nom du panneau pour les lecteurs d'écran. */
  readonly libelleOutils = input('Créer');
  /** true : la barre est fixée en bas de l'écran (sinon elle reste à sa place dans la page). */
  readonly fixe = input(false, { transform: booleanAttribute });
  /** false : changements sans animation (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });
  /** Index de l'outil choisi dans le panneau. */
  readonly outil = output<number>();

  protected readonly idPanneau = 'ngs-nav-mobile-creation-' + compteur++;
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
