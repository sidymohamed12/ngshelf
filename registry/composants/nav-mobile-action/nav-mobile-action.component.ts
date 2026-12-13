import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  input,
  model,
  output,
} from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

export type IconeNav =
  | 'accueil'
  | 'recherche'
  | 'favoris'
  | 'messages'
  | 'profil'
  | 'panier'
  | 'calendrier'
  | 'plus'
  | 'camera'
  | 'note'
  | 'micro';

export interface OngletNav {
  readonly libelle: string;
  readonly icone: IconeNav;
  /** Route : l'onglet devient un lien et s'active tout seul quand sa route est active. */
  readonly route?: string;
  /** Nombre affiché en pastille (messages non lus…) ; 0 ou absent : pas de pastille. */
  readonly badge?: number;
}

interface ElementNav extends OngletNav {
  readonly index: number;
  readonly trace: string;
  readonly badgeTexte: string;
  /** Nom annoncé : le libellé, et le nombre de la pastille s'il y en a une. */
  readonly etiquette: string;
}

/** Action proposée par le bouton central (menu en éventail). */
export interface ActionNav {
  readonly libelle: string;
  readonly icone: IconeNav;
}

interface ElementAction extends ActionNav {
  readonly index: number;
  readonly trace: string;
  /** Direction de l'action autour du bouton : sinus et opposé du cosinus de son angle. */
  readonly ax: number;
  readonly ay: number;
}

/** Icônes au trait, 24 × 24 (dessinées pour NgShelf, MIT). */
const ICONES: Readonly<Record<IconeNav, string>> = {
  accueil: 'M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z',
  recherche: 'M11 4a7 7 0 1 1 0 14 7 7 0 0 1 0-14zM20 20l-4-4',
  favoris: 'M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z',
  messages: 'M4 5h16v11H9l-5 4z',
  profil: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0',
  panier: 'M6 7h12l-1 13H7zM9 7a3 3 0 0 1 6 0',
  calendrier: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',
  plus: 'M12 5v14M5 12h14',
  camera: 'M4 8h3l2-3h6l2 3h3v11H4zM12 17a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z',
  note: 'M4 20h4L19 9l-4-4L4 16zM14 6l4 4',
  micro: 'M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM6 11a6 6 0 0 0 12 0M12 17v4',
};

/** Au-delà, la pastille affiche « 99+ ». */
const BADGE_MAX = 99;

/** Éventail des actions : de -55° à 55° autour de la verticale. */
const ANGLE_DEPART = -55;
const ANGLE_TOTAL = 110;
const DEGRES_PAR_RADIAN = 180 / Math.PI;
const PRECISION = 1000;

let compteur = 0;

function arrondir(valeur: number): number {
  return Math.round(valeur * PRECISION) / PRECISION;
}

function elementAction(action: ActionNav, index: number, total: number): ElementAction {
  const angle = total === 1 ? 0 : ANGLE_DEPART + (ANGLE_TOTAL * index) / (total - 1);
  const radians = angle / DEGRES_PAR_RADIAN;
  return {
    ...action,
    index,
    trace: ICONES[action.icone],
    ax: arrondir(Math.sin(radians)),
    ay: arrondir(-Math.cos(radians)),
  };
}

function elementNav(onglet: OngletNav, index: number): ElementNav {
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

/**
 * Barre de navigation du bas avec un bouton central surélevé : il déploie ses actions en éventail (Échap referme), ou émet `creer` s'il n'en a pas.
 * Onglets en boutons (`actif` change au clic) ou en liens (`route` : l'onglet actif suit le routeur).
 */
@Component({
  selector: 'ngs-nav-mobile-action',
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './nav-mobile-action.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NavMobileActionComponent {
  readonly onglets = input.required<readonly OngletNav[]>();
  /** Index de l'onglet actif. */
  readonly actif = model(0);
  /** Nom de la navigation pour les lecteurs d'écran. */
  readonly libelle = input('Navigation principale');
  /** true : la barre est fixée en bas de l'écran (sinon elle reste à sa place dans la page). */
  readonly fixe = input(false, { transform: booleanAttribute });
  /** false : changements d'onglet sans animation (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  /** Actions du bouton central ; vide : le bouton émet seulement `creer`. */
  readonly actions = input<readonly ActionNav[]>([]);
  /** Nom du bouton central pour les lecteurs d'écran. */
  readonly libelleCreer = input('Créer');
  /** Menu des actions ouvert. */
  readonly ouvert = model(false);
  /** Clic sur le bouton central quand il n'a pas d'actions. */
  readonly creer = output<void>();
  /** Index de l'action choisie dans le menu. */
  readonly action = output<number>();

  protected readonly idMenu = 'ngs-nav-mobile-action-' + compteur++;
  /** Onglets avec, au milieu, la place du bouton central (null). */
  protected readonly rangee = computed<readonly (ElementNav | null)[]>(() => {
    const elements = this.elements();
    const milieu = Math.ceil(elements.length / 2);
    return [...elements.slice(0, milieu), null, ...elements.slice(milieu)];
  });
  protected readonly elementsActions = computed(() => {
    const actions = this.actions();
    return actions.map((action, index) => elementAction(action, index, actions.length));
  });

  protected basculer(): void {
    if (this.actions().length === 0) {
      this.creer.emit();
      return;
    }
    this.ouvert.update((ouvert) => !ouvert);
  }

  protected choisirAction(index: number): void {
    this.action.emit(index);
    this.ouvert.set(false);
  }

  protected fermer(): void {
    this.ouvert.set(false);
  }

  protected readonly elements = computed(() => this.onglets().map(elementNav));
  protected readonly nombre = computed(() => Math.max(1, this.onglets().length));
  protected readonly indexActif = computed(() =>
    Math.min(Math.max(0, Math.round(this.actif())), this.nombre() - 1),
  );

  protected choisir(index: number): void {
    this.actif.set(index);
  }

  protected surActivation(index: number, actif: boolean): void {
    if (actif) this.actif.set(index);
  }
}
