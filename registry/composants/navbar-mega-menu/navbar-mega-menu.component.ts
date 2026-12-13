import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  input,
  model,
  output,
  ElementRef,
  HostListener,
  inject,
  signal,
} from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

export interface SousLien {
  readonly libelle: string;
  /** Courte description, affichée sous le libellé dans le méga-menu. */
  readonly description?: string;
  readonly route?: string;
  readonly href?: string;
}

export interface LienNav {
  readonly libelle: string;
  /** Route Angular : le lien devient un RouterLink et s'active tout seul. */
  readonly route?: string;
  /** Adresse d'un lien ordinaire (ignorée si `route` est donnée). */
  readonly href?: string;
  /** Sous-liens : le lien devient un bouton qui ouvre un panneau (grand écran) ou un accordéon (mobile). */
  readonly enfants?: readonly SousLien[];
}

let compteur = 0;

/**
 * Navbar à méga-menu : panneau en colonnes sur grand écran, accordéon dans le menu mobile. Elle suit la largeur de son conteneur.
 */
@Component({
  selector: 'ngs-navbar-mega-menu',
  imports: [NgTemplateOutlet, RouterLink, RouterLinkActive],
  templateUrl: './navbar-mega-menu.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NavbarMegaMenuComponent {
  /** Liens de la barre : { libelle, route? | href? }. */
  readonly liens = input.required<readonly LienNav[]>();
  /** Index du lien actif (suivi tout seul pour les liens à `route`). */
  readonly actif = model(0);
  /** Nom de la marque, à côté de la pastille. */
  readonly marque = input('Atelier');
  /** Route du lien de la marque. */
  readonly accueil = input('/');
  /** Libellé du bouton d'action ; vide : pas de bouton. */
  readonly action = input('');
  /** Nom de la navigation pour les lecteurs d'écran. */
  readonly libelle = input('Navigation principale');
  /** Noms du bouton de menu (mobile) selon qu'il ouvre ou ferme le menu. */
  readonly libelleMenu = input('Ouvrir le menu');
  readonly libelleFermer = input('Fermer le menu');
  /** Menu ouvert (mobile). */
  readonly ouvert = model(false);
  /** false : changements sans animation (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });
  /** Clic sur le bouton d'action. */
  readonly agir = output<void>();
  protected readonly megaOuvert = signal(-1);
  protected readonly accordeon = signal(-1);
  readonly #hote = inject<ElementRef<HTMLElement>>(ElementRef);

  protected readonly idPanneau = 'ngs-navbar-mega-menu-' + compteur++;
  protected readonly indexActif = computed(() =>
    Math.min(Math.max(0, Math.round(this.actif())), Math.max(0, this.liens().length - 1)),
  );
  protected readonly etiquetteMenu = computed(() =>
    this.ouvert() ? this.libelleFermer() : this.libelleMenu(),
  );

  protected basculer(): void {
    this.ouvert.update((ouvert) => !ouvert);
  }

  protected fermer(): void {
    this.ouvert.set(false);
    this.megaOuvert.set(-1);
    this.accordeon.set(-1);
  }

  protected surActivation(index: number, actif: boolean): void {
    if (actif) this.actif.set(index);
  }

  protected surLien(evenement: Event, lien: LienNav, index: number): void {
    if (lien.href === undefined) evenement.preventDefault();
    this.actif.set(index);
    this.fermer();
  }

  protected basculerMega(index: number): void {
    this.megaOuvert.update((courant) => (courant === index ? -1 : index));
  }

  protected basculerAccordeon(index: number): void {
    this.accordeon.update((courant) => (courant === index ? -1 : index));
  }

  protected choisirSous(index: number): void {
    this.actif.set(index);
    this.fermer();
  }

  protected surSousLien(evenement: Event, sous: SousLien, index: number): void {
    if (sous.href === undefined) evenement.preventDefault();
    this.choisirSous(index);
  }

  @HostListener('document:click', ['$event'])
  protected surClicDocument(evenement: Event): void {
    if (!this.#hote.nativeElement.contains(evenement.target as Node)) this.megaOuvert.set(-1);
  }
}
