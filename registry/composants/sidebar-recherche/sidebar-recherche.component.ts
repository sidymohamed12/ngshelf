import { DOCUMENT, NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  afterNextRender,
  booleanAttribute,
  computed,
  inject,
  input,
  model,
  signal,
  viewChild,
} from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

export interface ElementRecherche {
  readonly libelle: string;
  /** Tracé SVG (attribut d, grille 24 × 24, trait) de l'icône. */
  readonly icone: string;
  /** Route Angular : le lien devient un RouterLink et s'active tout seul. */
  readonly route?: string;
  /** Adresse d'un lien ordinaire (ignorée si `route` est donnée). */
  readonly href?: string;
  /** Pastille de comptage ; masquée à 0. */
  readonly badge?: number;
  /** Autres mots qui font trouver l'élément (sans surlignage). */
  readonly motsCles?: readonly string[];
}

/** Un élément trouvé, découpé autour du passage à surligner. */
interface Resultat {
  readonly element: ElementRecherche;
  readonly index: number;
  readonly avant: string;
  readonly trouve: string;
  readonly apres: string;
}

const TOUCHE_RACCOURCI = '/';
const CHAMPS_DE_SAISIE = new Set(['INPUT', 'TEXTAREA', 'SELECT']);

const SELECTEUR_FOCUS = 'a[href], button:not([disabled]), input:not([disabled])';

/** Contenu du panneau mobile : le champ de recherche avec ses résultats, ou les liens seuls. */
type ModePanneau = 'menu' | 'recherche';

let compteur = 0;

function estVisible(element: HTMLElement): boolean {
  return typeof element.checkVisibility === 'function'
    ? element.checkVisibility({ visibilityProperty: true })
    : true;
}

function ciblesVisibles(racine: HTMLElement): HTMLElement[] {
  return [...racine.querySelectorAll<HTMLElement>(SELECTEUR_FOCUS)].filter(estVisible);
}
/** Minuscules sans accents : « Réglages » se trouve en tapant « regl ». */
function normaliser(texte: string): string {
  return texte.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

function decouper(element: ElementRecherche, index: number, terme: string): Resultat[] {
  const position = normaliser(element.libelle).indexOf(terme);
  if (position >= 0) {
    const fin = position + terme.length;
    return [
      {
        element,
        index,
        avant: element.libelle.slice(0, position),
        trouve: element.libelle.slice(position, fin),
        apres: element.libelle.slice(fin),
      },
    ];
  }
  const parMotCle = (element.motsCles ?? []).some((mot) => normaliser(mot).includes(terme));
  return parMotCle ? [{ element, index, avant: element.libelle, trouve: '', apres: '' }] : [];
}

function estSaisie(cible: EventTarget | null): boolean {
  const element = cible as HTMLElement | null;
  return element !== null && (CHAMPS_DE_SAISIE.has(element.tagName) || element.isContentEditable);
}

/**
 * Sidebar à recherche : un champ en haut filtre les liens en direct (accents ignorés, passage surligné),
 * la touche « / » y mène ; sous 48 rem, une barre fixe : la recherche ouvre le panneau en plein écran,
 * le burger l'ouvre avec les seuls liens.
 */
@Component({
  selector: 'ngs-sidebar-recherche',
  imports: [NgTemplateOutlet, RouterLink, RouterLinkActive],
  templateUrl: './sidebar-recherche.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SidebarRechercheComponent {
  /** Éléments du menu : { libelle, icone, route? | href?, badge?, motsCles? }. */
  readonly elements = input.required<readonly ElementRecherche[]>();
  /** Index (dans `elements`) de l'élément actif ; suivi tout seul pour les éléments à `route`. */
  readonly actif = model(0);
  /** Texte cherché, à lier avec [(requete)]. */
  readonly requete = model('');
  /** Nom de la marque. */
  readonly marque = input('Atelier');
  /** Route du lien de la marque. */
  readonly accueil = input('/');
  /** Nom de la navigation pour les lecteurs d'écran. */
  readonly libelle = input('Navigation principale');
  /** Texte et nom du champ de recherche, et texte du bouton qui l'ouvre sur mobile. */
  readonly libelleRecherche = input('Rechercher');
  /** Nom du bouton qui ferme la recherche (mobile). */
  readonly libelleFermer = input('Fermer la recherche');
  /** Noms du bouton burger (mobile) qui ouvre les liens seuls, et du bouton qui ferme ce menu. */
  readonly libelleMenu = input('Ouvrir le menu');
  readonly libelleFermerMenu = input('Fermer le menu');
  /** Nom du bouton qui efface le texte cherché. */
  readonly libelleEffacer = input('Effacer la recherche');
  /** Messages de résultat : « 1 résultat », « 3 résultats », « Aucun résultat ». */
  readonly texteResultat = input('résultat');
  readonly texteResultats = input('résultats');
  readonly texteAucun = input('Aucun résultat');
  /** Recherche ouverte en plein écran (mobile). */
  readonly ouvert = model(false);
  /** false : changements sans animation (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly resultats = computed<Resultat[]>(() => {
    const terme = normaliser(this.requete().trim());
    return this.elements().flatMap((element, index) => decouper(element, index, terme));
  });
  protected readonly statut = computed(() => {
    if (this.requete().trim() === '') return '';
    const nombre = this.resultats().length;
    if (nombre === 0) return this.texteAucun();
    const mot = nombre === 1 ? this.texteResultat() : this.texteResultats();
    return `${nombre} ${mot}`;
  });
  protected readonly mode = signal<ModePanneau>('recherche');
  protected readonly etiquetteFermer = computed(() =>
    this.mode() === 'menu' ? this.libelleFermerMenu() : this.libelleFermer(),
  );
  protected readonly indexActif = computed(() =>
    Math.min(Math.max(0, Math.round(this.actif())), Math.max(0, this.elements().length - 1)),
  );

  private readonly champ = viewChild.required<ElementRef<HTMLInputElement>>('champ');

  constructor() {
    const document = inject(DOCUMENT);
    const destruction = inject(DestroyRef);
    afterNextRender(() => {
      const ecouteur = (evenement: KeyboardEvent): void => this.surRaccourci(evenement);
      document.addEventListener('keydown', ecouteur);
      destruction.onDestroy(() => document.removeEventListener('keydown', ecouteur));
    });
  }

  protected readonly idFeuille = 'ngs-sidebar-recherche-' + compteur++;
  private readonly injecteur = inject(Injector);
  private readonly panneau = viewChild.required<ElementRef<HTMLElement>>('panneau');
  private readonly declencheur = viewChild.required<ElementRef<HTMLElement>>('declencheur');
  private readonly declencheurMenu = viewChild.required<ElementRef<HTMLElement>>('declencheurMenu');

  /** Barre de recherche (mobile) : ouvre le panneau avec le champ de recherche. */
  protected basculer(): void {
    if (this.ouvert()) {
      this.fermer();
      return;
    }
    this.mode.set('recherche');
    this.ouvert.set(true);
    afterNextRender(() => this.champ().nativeElement.focus(), {
      injector: this.injecteur,
    });
  }

  /** Burger (mobile) : ouvre le panneau avec les seuls liens, sans filtre. */
  protected basculerMenu(): void {
    if (this.ouvert()) {
      this.fermer();
      return;
    }
    this.mode.set('menu');
    this.requete.set('');
    this.ouvert.set(true);
    afterNextRender(() => ciblesVisibles(this.panneau().nativeElement)[0]?.focus(), {
      injector: this.injecteur,
    });
  }

  protected fermer(): void {
    if (!this.ouvert()) return;
    this.ouvert.set(false);
    const origine = this.mode() === 'menu' ? this.declencheurMenu() : this.declencheur();
    origine.nativeElement.focus();
  }

  /** Garde le focus dans le panneau tant qu'il est ouvert (mobile). */
  protected pieger(evenement: KeyboardEvent): void {
    if (evenement.key !== 'Tab' || !this.ouvert()) return;
    const cibles = ciblesVisibles(this.panneau().nativeElement);
    const premiere = cibles[0];
    const derniere = cibles.at(-1);
    const courant = this.panneau().nativeElement.ownerDocument.activeElement;
    if (evenement.shiftKey && courant === premiere) {
      evenement.preventDefault();
      derniere?.focus();
    } else if (!evenement.shiftKey && courant === derniere) {
      evenement.preventDefault();
      premiere?.focus();
    }
  }
  protected surSaisie(evenement: Event): void {
    this.requete.set((evenement.target as HTMLInputElement).value);
  }

  protected effacer(): void {
    this.requete.set('');
    this.champ().nativeElement.focus();
  }

  protected surEchap(): void {
    if (this.ouvert()) this.fermer();
    else if (this.requete() !== '') this.requete.set('');
  }

  /** Entrée sur le champ ouvre le premier résultat. */
  protected ouvrirPremier(): void {
    this.panneau().nativeElement.querySelector<HTMLElement>('nav a')?.click();
  }

  /** Flèches : du champ vers la liste, dans la liste, et retour au champ depuis le premier lien. */
  protected naviguer(evenement: KeyboardEvent): void {
    const liens = [...this.panneau().nativeElement.querySelectorAll<HTMLElement>('nav a')];
    const position = liens.indexOf(evenement.target as HTMLElement);
    if (evenement.key === 'ArrowDown') liens[position + 1]?.focus();
    else if (evenement.key === 'ArrowUp' && position === 0) this.champ().nativeElement.focus();
    else if (evenement.key === 'ArrowUp') liens[position - 1]?.focus();
    else return;
    evenement.preventDefault();
  }

  protected versListe(evenement: Event): void {
    const premier = this.panneau().nativeElement.querySelector<HTMLElement>('nav a');
    if (premier === null) return;
    evenement.preventDefault();
    premier.focus();
  }

  protected surActivation(index: number, actif: boolean): void {
    if (actif) this.actif.set(index);
  }

  protected surLien(evenement: Event, element: ElementRecherche, index: number): void {
    if (element.href === undefined) evenement.preventDefault();
    this.actif.set(index);
    this.fermer();
  }

  private surRaccourci(evenement: KeyboardEvent): void {
    const modifie = evenement.ctrlKey || evenement.metaKey || evenement.altKey;
    if (evenement.key !== TOUCHE_RACCOURCI || modifie || estSaisie(evenement.target)) return;
    evenement.preventDefault();
    this.mode.set('recherche');
    this.ouvert.set(true);
    afterNextRender(() => this.champ().nativeElement.focus(), { injector: this.injecteur });
  }
}
