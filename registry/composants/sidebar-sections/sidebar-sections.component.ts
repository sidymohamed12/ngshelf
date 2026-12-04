import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  booleanAttribute,
  computed,
  inject,
  input,
  model,
  viewChild,
} from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

export interface ElementSection {
  /** Identifiant stable : sert d'élément actif. */
  readonly id: string;
  readonly libelle: string;
  /** Tracé SVG (attribut d, grille 24 × 24, trait) de l'icône. */
  readonly icone: string;
  /** Route Angular : le lien devient un RouterLink et s'active tout seul. */
  readonly route?: string;
  /** Adresse d'un lien ordinaire (ignorée si `route` est donnée). */
  readonly href?: string;
  /** Pastille de comptage ; masquée à 0. */
  readonly badge?: number;
}

export interface GroupeSection {
  readonly id: string;
  readonly libelle: string;
  readonly elements: readonly ElementSection[];
}

const SELECTEUR_FOCUS = 'a[href], button:not([disabled])';

let compteur = 0;

function estVisible(element: HTMLElement): boolean {
  return typeof element.checkVisibility === 'function'
    ? element.checkVisibility({ visibilityProperty: true })
    : true;
}

function ciblesVisibles(racine: HTMLElement): HTMLElement[] {
  return [...racine.querySelectorAll<HTMLElement>(SELECTEUR_FOCUS)].filter(estVisible);
}

/**
 * Sidebar à sections : des groupes étiquetés (titre, liens, pastilles) et un pied d'aide, fixés au bord
 * de l'écran ; sous 48 rem, une barre haute fixe et un bouton burger qui ouvre le même contenu en tiroir.
 */
@Component({
  selector: 'ngs-sidebar-sections',
  imports: [NgTemplateOutlet, RouterLink, RouterLinkActive],
  templateUrl: './sidebar-sections.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SidebarSectionsComponent {
  /** Groupes du menu : { id, libelle, elements: [{ id, libelle, icone, route? | href?, badge? }] }. */
  readonly groupes = input.required<readonly GroupeSection[]>();
  /** Identifiant de l'élément actif (suivi tout seul pour les éléments à `route`). */
  readonly actif = model('');
  /** Nom de la marque. */
  readonly marque = input('Atelier');
  /** Route du lien de la marque. */
  readonly accueil = input('/');
  /** Nom de la navigation pour les lecteurs d'écran. */
  readonly libelle = input('Navigation principale');
  /** Texte et adresse du lien d'aide du pied. */
  readonly libelleAide = input('Aide et support');
  readonly hrefAide = input('#');
  /** Noms du bouton burger (mobile) selon qu'il ouvre ou ferme le tiroir. */
  readonly libelleMenu = input('Ouvrir le menu');
  readonly libelleFermer = input('Fermer le menu');
  /** Tiroir ouvert (mobile). */
  readonly ouvert = model(false);
  /** false : changements sans animation (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly etiquetteMenu = computed(() =>
    this.ouvert() ? this.libelleFermer() : this.libelleMenu(),
  );

  protected readonly idFeuille = 'ngs-sidebar-sections-' + compteur++;
  private readonly injecteur = inject(Injector);
  private readonly panneau = viewChild.required<ElementRef<HTMLElement>>('panneau');
  private readonly declencheur = viewChild.required<ElementRef<HTMLElement>>('declencheur');

  protected idTitre(id: string): string {
    return `${this.idFeuille}-titre-${id}`;
  }

  protected basculer(): void {
    if (this.ouvert()) {
      this.fermer();
      return;
    }
    this.ouvert.set(true);
    afterNextRender(() => ciblesVisibles(this.panneau().nativeElement)[0]?.focus(), {
      injector: this.injecteur,
    });
  }

  protected fermer(): void {
    if (!this.ouvert()) return;
    this.ouvert.set(false);
    this.declencheur().nativeElement.focus();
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

  protected surActivation(id: string, actif: boolean): void {
    if (actif) this.actif.set(id);
  }

  protected surLien(evenement: Event, element: ElementSection): void {
    if (element.href === undefined) evenement.preventDefault();
    this.actif.set(element.id);
    this.fermer();
  }
}
