import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  input,
  model,
} from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

export interface ElementLateral {
  readonly libelle: string;
  /** Tracé SVG (attribut d, grille 24 × 24, trait) de l'icône. */
  readonly icone: string;
  /** Route Angular : l'élément devient un RouterLink et s'active tout seul. */
  readonly route?: string;
  /** Adresse d'un lien ordinaire (ignorée si `route` est donnée). */
  readonly href?: string;
  /** Pastille de comptage (ex. messages non lus) ; masquée à 0. */
  readonly badge?: number;
}

let compteur = 0;

/**
 * Navbar latérale : rail d'icônes qui se déplie au survol ou au focus, épinglable ;
 * sous 48 rem, une barre en haut ouvre le même menu en tiroir.
 */
@Component({
  selector: 'ngs-navbar-laterale',
  imports: [NgTemplateOutlet, RouterLink, RouterLinkActive],
  templateUrl: './navbar-laterale.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NavbarLateraleComponent {
  /** Éléments du menu : { libelle, icone, route? | href?, badge? }. */
  readonly elements = input.required<readonly ElementLateral[]>();
  /** Index de l'élément actif (suivi tout seul pour les éléments à `route`). */
  readonly actif = model(0);
  /** Nom de la marque. */
  readonly marque = input('Atelier');
  /** Route du lien de la marque. */
  readonly accueil = input('/');
  /** Nom de la navigation pour les lecteurs d'écran. */
  readonly libelle = input('Navigation principale');
  /** Noms du bouton de menu (mobile) selon qu'il ouvre ou ferme le tiroir. */
  readonly libelleMenu = input('Ouvrir le menu');
  readonly libelleFermer = input('Fermer le menu');
  /** Noms du bouton qui épingle le rail déplié (grand écran). */
  readonly libelleEpingler = input('Épingler le menu');
  readonly libelleDetacher = input('Détacher le menu');
  /** Tiroir ouvert (mobile). */
  readonly ouvert = model(false);
  /** Rail épinglé déplié (grand écran). */
  readonly epingle = model(false);
  /** false : changements sans animation (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly idRail = 'ngs-navbar-laterale-' + compteur++;
  protected readonly indexActif = computed(() =>
    Math.min(Math.max(0, Math.round(this.actif())), Math.max(0, this.elements().length - 1)),
  );
  protected readonly etiquetteMenu = computed(() =>
    this.ouvert() ? this.libelleFermer() : this.libelleMenu(),
  );
  protected readonly etiquetteEpingle = computed(() =>
    this.epingle() ? this.libelleDetacher() : this.libelleEpingler(),
  );

  protected basculer(): void {
    this.ouvert.update((ouvert) => !ouvert);
  }

  protected fermer(): void {
    this.ouvert.set(false);
  }

  protected basculerEpingle(): void {
    this.epingle.update((epingle) => !epingle);
  }

  protected surActivation(index: number, actif: boolean): void {
    if (actif) this.actif.set(index);
  }

  protected surLien(evenement: Event, element: ElementLateral, index: number): void {
    if (element.href === undefined) evenement.preventDefault();
    this.actif.set(index);
    this.fermer();
  }
}
