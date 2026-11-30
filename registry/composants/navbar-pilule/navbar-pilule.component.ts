import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  input,
  model,
  output,
  HostListener,
  signal,
} from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

export interface LienNav {
  readonly libelle: string;
  /** Route Angular : le lien devient un RouterLink et s'active tout seul. */
  readonly route?: string;
  /** Adresse d'un lien ordinaire (ignorée si `route` est donnée). */
  readonly href?: string;
}

let compteur = 0;

/**
 * Navbar en pilule flottante qui se resserre au défilement. Elle suit la largeur de son conteneur : liens en ligne dès 48 rem, burger en dessous.
 */
@Component({
  selector: 'ngs-navbar-pilule',
  imports: [NgTemplateOutlet, RouterLink, RouterLinkActive],
  templateUrl: './navbar-pilule.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NavbarPiluleComponent {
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
  /** Distance de défilement (px) au-delà de laquelle la pilule se resserre. */
  readonly seuil = input(24);
  protected readonly reduit = signal(false);

  protected readonly idPanneau = 'ngs-navbar-pilule-' + compteur++;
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
  }

  protected surActivation(index: number, actif: boolean): void {
    if (actif) this.actif.set(index);
  }

  protected surLien(evenement: Event, lien: LienNav, index: number): void {
    if (lien.href === undefined) evenement.preventDefault();
    this.actif.set(index);
    this.fermer();
  }

  @HostListener('window:scroll')
  protected surDefilement(): void {
    this.reduit.set(window.scrollY > this.seuil());
  }
}
