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

/** Écart de défilement (px) sous lequel on ne change pas l'état. */
const SEUIL_DEFILEMENT_PX = 8;
/** Au-dessus de cette position (px), la barre reste toujours visible. */
const HAUTEUR_MIN_PX = 80;

let compteur = 0;

/**
 * Navbar qui se masque en descendant et revient en remontant, avec une barre de progression de lecture. Elle suit la largeur de son conteneur.
 */
@Component({
  selector: 'ngs-navbar-masquee',
  imports: [NgTemplateOutlet, RouterLink, RouterLinkActive],
  templateUrl: './navbar-masquee.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NavbarMasqueeComponent {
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
  protected readonly masquee = signal(false);
  protected readonly progres = signal(0);
  #dernier = 0;

  protected readonly idPanneau = 'ngs-navbar-masquee-' + compteur++;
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
    const y = window.scrollY;
    const ecart = y - this.#dernier;
    if (Math.abs(ecart) >= SEUIL_DEFILEMENT_PX) {
      this.masquee.set(ecart > 0 && y > HAUTEUR_MIN_PX && !this.ouvert());
      this.#dernier = y;
    }
    const total = document.documentElement.scrollHeight - window.innerHeight;
    const part = total > 0 ? Math.min(1, Math.max(0, y / total)) : 0;
    this.progres.set(Math.round(part * 1000) / 1000);
  }
}
