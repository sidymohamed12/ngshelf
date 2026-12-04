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

export interface ElementFlottant {
  readonly libelle: string;
  /** Tracé SVG (attribut d, grille 24 × 24, trait) de l'icône. */
  readonly icone: string;
  /** Route Angular : l'élément devient un RouterLink et s'active tout seul. */
  readonly route?: string;
  /** Adresse d'un lien ordinaire (ignorée si `route` est donnée). */
  readonly href?: string;
  /** Pastille de comptage ; masquée à 0. */
  readonly badge?: number;
}

const SELECTEUR_FOCUS = 'a[href], button:not([disabled]), input:not([disabled])';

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
 * Sidebar flottante : une carte détachée des bords, dont une pastille pleine glisse jusqu'à l'élément actif ;
 * sous 48 rem, une capsule en bas de l'écran qui se déplie vers le haut.
 */
@Component({
  selector: 'ngs-sidebar-flottante',
  imports: [NgTemplateOutlet, RouterLink, RouterLinkActive],
  templateUrl: './sidebar-flottante.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SidebarFlottanteComponent {
  /** Éléments du menu : { libelle, icone, route? | href?, badge? }. */
  readonly elements = input.required<readonly ElementFlottant[]>();
  /** Index de l'élément actif (suivi tout seul pour les éléments à `route`). */
  readonly actif = model(0);
  /** Nom de la marque. */
  readonly marque = input('Atelier');
  /** Route du lien de la marque. */
  readonly accueil = input('/');
  /** Nom de la navigation pour les lecteurs d'écran. */
  readonly libelle = input('Navigation principale');
  /** Noms du bouton de la capsule (mobile) selon qu'elle s'ouvre ou se ferme. */
  readonly libelleMenu = input('Ouvrir le menu');
  readonly libelleFermer = input('Fermer le menu');
  /** Capsule dépliée (mobile). */
  readonly ouvert = model(false);
  /** false : changements sans animation (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly indexActif = computed(() =>
    Math.min(Math.max(0, Math.round(this.actif())), Math.max(0, this.elements().length - 1)),
  );
  protected readonly elementActif = computed(() => this.elements()[this.indexActif()]);
  protected readonly nomBouton = computed(() => {
    const action = this.ouvert() ? this.libelleFermer() : this.libelleMenu();
    return `${action} (${this.elementActif()?.libelle ?? ''})`;
  });

  protected readonly idFeuille = 'ngs-sidebar-flottante-' + compteur++;
  private readonly injecteur = inject(Injector);
  private readonly panneau = viewChild.required<ElementRef<HTMLElement>>('panneau');
  private readonly declencheur = viewChild.required<ElementRef<HTMLElement>>('declencheur');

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
  protected surActivation(index: number, actif: boolean): void {
    if (actif) this.actif.set(index);
  }

  protected surLien(evenement: Event, element: ElementFlottant, index: number): void {
    if (element.href === undefined) evenement.preventDefault();
    this.actif.set(index);
    this.fermer();
  }
}
