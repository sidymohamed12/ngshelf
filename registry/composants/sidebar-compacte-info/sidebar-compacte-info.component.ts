import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  booleanAttribute,
  computed,
  input,
  model,
  viewChild,
} from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

export interface ElementCompact {
  readonly libelle: string;
  /** Tracé SVG (attribut d, grille 24 × 24, trait) de l'icône. */
  readonly icone: string;
  /** Route Angular : l'élément devient un RouterLink et s'active tout seul. */
  readonly route?: string;
  /** Adresse d'un lien ordinaire (ignorée si `route` est donnée). */
  readonly href?: string;
  /** Pastille de notification sur l'icône ; masquée à 0. */
  readonly badge?: number;
}

let compteur = 0;

/**
 * Sidebar compacte : une colonne étroite, icône au-dessus du libellé, pastille de notification ;
 * sous 48 rem, une barre du bas limitée à `maximum` entrées, le reste passant dans « Plus ».
 */
@Component({
  selector: 'ngs-sidebar-compacte-info',
  imports: [NgTemplateOutlet, RouterLink, RouterLinkActive],
  templateUrl: './sidebar-compacte-info.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SidebarCompacteInfoComponent {
  /** Éléments du menu : { libelle, icone, route? | href?, badge? }. */
  readonly elements = input.required<readonly ElementCompact[]>();
  /** Index de l'élément actif (suivi tout seul pour les éléments à `route`). */
  readonly actif = model(0);
  /** Nombre d'entrées de la barre du bas, bouton « Plus » compris quand il y en a trop. */
  readonly maximum = input(5);
  /** Nom de la marque. */
  readonly marque = input('Atelier');
  /** Route du lien de la marque. */
  readonly accueil = input('/');
  /** Nom de la navigation pour les lecteurs d'écran. */
  readonly libelle = input('Navigation principale');
  /** Texte du bouton qui ouvre les autres entrées (mobile). */
  readonly libellePlus = input('Plus');
  /** Feuille des autres entrées ouverte (mobile). */
  readonly ouvert = model(false);
  /** false : changements sans animation (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly idFeuille = 'ngs-sidebar-compacte-info-' + compteur++;
  protected readonly indexActif = computed(() =>
    Math.min(Math.max(0, Math.round(this.actif())), Math.max(0, this.elements().length - 1)),
  );
  /** Entrées montrées dans la barre du bas : toutes, ou `maximum - 1` quand « Plus » prend la place. */
  protected readonly nombreVisibles = computed(() => {
    const total = this.elements().length;
    const places = Math.max(1, Math.round(this.maximum()));
    return total > places ? Math.max(1, places - 1) : total;
  });
  protected readonly debordement = computed(() => this.elements().slice(this.nombreVisibles()));
  protected readonly plusActif = computed(
    () => this.debordement().length > 0 && this.indexActif() >= this.nombreVisibles(),
  );

  private readonly boutonPlus = viewChild<ElementRef<HTMLElement>>('boutonPlus');

  protected basculer(): void {
    this.ouvert.update((ouvert) => !ouvert);
  }

  protected fermer(): void {
    if (!this.ouvert()) return;
    this.ouvert.set(false);
    this.boutonPlus()?.nativeElement.focus();
  }

  protected surActivation(index: number, actif: boolean): void {
    if (actif) this.actif.set(index);
  }

  protected surLien(evenement: Event, element: ElementCompact, index: number): void {
    if (element.href === undefined) evenement.preventDefault();
    this.actif.set(index);
    this.fermer();
  }
}
