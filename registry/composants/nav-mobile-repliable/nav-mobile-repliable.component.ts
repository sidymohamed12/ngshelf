import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  input,
  model,
  output,
  signal,
} from '@angular/core';

export type IconeNav =
  | 'accueil'
  | 'boite'
  | 'cible'
  | 'cube'
  | 'couches'
  | 'reglages'
  | 'chevrons'
  | 'recherche'
  | 'profil'
  | 'calendrier'
  | 'dossier'
  | 'cloche';

export interface ElementMenu {
  readonly libelle: string;
  readonly icone: IconeNav;
  /** Nombre affiché (pastille dans la barre, chiffre dans le menu) ; 0 ou absent : rien. */
  readonly badge?: number;
}

interface ElementAffiche extends ElementMenu {
  readonly index: number;
  readonly trace: string;
  readonly badgeTexte: string;
  /** Nom annoncé : le libellé, et le nombre s'il y en a un. */
  readonly etiquette: string;
}

/** Icônes au trait, 24 × 24 (dessinées pour NgShelf, MIT). */
const ICONES: Readonly<Record<IconeNav, string>> = {
  accueil: 'M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z',
  boite: 'M4 13l2-7h12l2 7v6H4zM4 13h5a3 3 0 0 0 6 0h5',
  cible: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5M12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4z',
  cube: 'M12 3l8 4.5v9L12 21l-8-4.5v-9zM12 12l8-4.5M12 12v9M12 12 4 7.5',
  couches: 'M12 3l9 5-9 5-9-5zM3 13l9 5 9-5',
  reglages:
    'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19 12l2 1.5-2 3.4-2.3-.9-2 1.2-.4 2.6h-4l-.4-2.6-2-1.2-2.3.9-2-3.4L5 12l-2-1.5 2-3.4 2.3.9 2-1.2.4-2.6h4l.4 2.6 2 1.2 2.3-.9 2 3.4z',
  chevrons: 'M8 9l4-4 4 4M8 15l4 4 4-4',
  recherche: 'M11 4a7 7 0 1 1 0 14 7 7 0 0 1 0-14zM20 20l-4-4',
  profil: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0',
  calendrier: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',
  dossier: 'M3 6h6l2 2h10v11H3z',
  cloche: 'M6 16v-5a6 6 0 0 1 12 0v5l2 2H4zM10 21h4',
};

/** Au-delà, le nombre affiche « 99+ ». */
const BADGE_MAX = 99;
/** Déplacement (px) à partir duquel un appui devient un glissement. */
const SEUIL_GLISSEMENT_PX = 6;

let compteur = 0;

function elementAffiche(element: ElementMenu, index: number): ElementAffiche {
  const badge = element.badge ?? 0;
  const badgeTexte = badge > BADGE_MAX ? `${BADGE_MAX}+` : String(badge);
  return {
    ...element,
    index,
    trace: ICONES[element.icone],
    badgeTexte,
    etiquette: badge > 0 ? `${element.libelle} : ${badgeTexte}` : element.libelle,
  };
}

/** Index du bouton de la barre dont le centre est le plus proche de l'abscisse `x`. */
function boutonLePlusProche(barre: HTMLElement, x: number): number {
  const boutons = [...barre.querySelectorAll<HTMLElement>('[data-position]')];
  let meilleur = 0;
  let ecartMin = Number.POSITIVE_INFINITY;
  boutons.forEach((bouton, index) => {
    const rect = bouton.getBoundingClientRect();
    const ecart = Math.abs(rect.left + rect.width / 2 - x);
    if (ecart < ecartMin) {
      ecartMin = ecart;
      meilleur = index;
    }
  });
  return meilleur;
}

/**
 * Menu de navigation qui se replie en barre d'icônes (et se redéplie) avec, à côté, un bouton de recherche.
 * Dans la barre, on peut glisser le doigt : une bulle suit et choisit l'icône sous le doigt au relâché.
 */
@Component({
  selector: 'ngs-nav-mobile-repliable',
  templateUrl: './nav-mobile-repliable.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NavMobileRepliableComponent {
  /** Éléments du menu : { libelle, icone, badge? }. Les premiers vont dans la barre repliée. */
  readonly elements = input.required<readonly ElementMenu[]>();
  /** Index de l'élément actif. */
  readonly actif = model(0);
  /** Menu déployé (liste) ou replié (barre d'icônes). Replié par défaut : seule la barre du bas s'affiche. */
  readonly ouvert = model(false);
  /** Nombre d'éléments gardés dans la barre repliée ; le bouton de dépliage s'y ajoute. */
  readonly visibles = input(3);
  /** Nom du menu pour les lecteurs d'écran. */
  readonly libelle = input('Navigation principale');
  readonly libelleDeplier = input('Déplier le menu');
  readonly libelleRecherche = input('Rechercher');
  /** true : la barre est fixée en bas de l'écran (sinon elle reste à sa place dans la page). */
  readonly fixe = input(false, { transform: booleanAttribute });
  /** false : changements sans animation (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });
  /** Clic sur le bouton de recherche. */
  readonly rechercher = output<void>();

  protected readonly traceChevrons = ICONES.chevrons;
  protected readonly traceRecherche = ICONES.recherche;
  protected readonly idListe = 'ngs-nav-mobile-repliable-' + compteur++;
  protected readonly glisse = signal(false);
  protected readonly bulleX = signal(0);

  protected readonly affiches = computed(() => this.elements().map(elementAffiche));
  protected readonly nombreBarre = computed(() =>
    Math.min(Math.max(1, Math.round(this.visibles())), this.affiches().length),
  );
  protected readonly dansBarre = computed(() => this.affiches().slice(0, this.nombreBarre()));
  protected readonly indexActif = computed(() =>
    Math.min(Math.max(0, Math.round(this.actif())), Math.max(0, this.affiches().length - 1)),
  );
  /** L'élément actif n'est pas dans la barre repliée : pas de pastille dessous. */
  protected readonly horsBarre = computed(() => this.indexActif() >= this.nombreBarre());

  #debutX = 0;
  #aGlisse = false;
  #ignorerClic = false;

  protected choisir(index: number): void {
    if (this.#consommerClic()) return;
    this.actif.set(index);
  }

  protected choisirDansListe(index: number): void {
    this.actif.set(index);
    this.ouvert.set(false);
  }

  protected deplier(): void {
    if (this.#consommerClic()) return;
    this.ouvert.set(true);
  }

  protected replier(): void {
    this.ouvert.set(false);
  }

  protected debutGlisse(evenement: PointerEvent): void {
    if (evenement.button !== 0) return;
    this.#debutX = evenement.clientX;
    this.#aGlisse = false;
    this.#ignorerClic = false;
    this.glisse.set(true);
    this.bulleX.set(this.#positionDans(evenement));
  }

  protected glissement(evenement: PointerEvent): void {
    if (!this.glisse()) return;
    if (Math.abs(evenement.clientX - this.#debutX) > SEUIL_GLISSEMENT_PX) this.#aGlisse = true;
    this.bulleX.set(this.#positionDans(evenement));
  }

  protected finGlisse(evenement: PointerEvent): void {
    if (!this.glisse()) return;
    this.glisse.set(false);
    if (!this.#aGlisse) return;
    this.#ignorerClic = true;
    const index = boutonLePlusProche(evenement.currentTarget as HTMLElement, evenement.clientX);
    if (index < this.nombreBarre()) this.actif.set(index);
    else this.ouvert.set(true);
  }

  protected annulerGlisse(): void {
    this.glisse.set(false);
  }

  /** Un clic qui suit un glissement est déjà pris en compte au relâché. */
  #consommerClic(): boolean {
    const ignorer = this.#ignorerClic;
    this.#ignorerClic = false;
    return ignorer;
  }

  #positionDans(evenement: PointerEvent): number {
    const barre = evenement.currentTarget as HTMLElement;
    const rect = barre.getBoundingClientRect();
    return Math.round(Math.min(Math.max(evenement.clientX - rect.left, 0), rect.width));
  }
}
