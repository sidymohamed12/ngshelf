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

export interface NoeudArbre {
  /** Identifiant stable : sert d'élément actif et de clé de dépliage. */
  readonly id: string;
  readonly libelle: string;
  /** Tracé SVG (attribut d, grille 24 × 24, trait) de l'icône. */
  readonly icone?: string;
  /** Route Angular : le lien devient un RouterLink et s'active tout seul. */
  readonly route?: string;
  /** Adresse d'un lien ordinaire (ignorée si `route` est donnée). */
  readonly href?: string;
  /** Pastille de comptage ; masquée à 0. */
  readonly badge?: number;
  /** Sous-éléments (un seul niveau) : le nœud devient une section repliable. */
  readonly enfants?: readonly NoeudArbre[];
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
 * Sidebar arborescente : sections repliables sur deux niveaux, la page courante marquée par un filet ;
 * sous 48 rem, une barre en haut ouvre l'arbre dans une feuille qui monte du bas.
 */
@Component({
  selector: 'ngs-sidebar-arborescente',
  imports: [NgTemplateOutlet, RouterLink, RouterLinkActive],
  templateUrl: './sidebar-arborescente.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SidebarArborescenteComponent {
  /** Arbre de navigation : { id, libelle, icone?, route? | href?, badge?, enfants? }. */
  readonly noeuds = input.required<readonly NoeudArbre[]>();
  /** Identifiant du nœud actif (suivi tout seul pour les nœuds à `route`). */
  readonly actif = model('');
  /** Identifiants des sections dépliées. */
  readonly deplies = model<readonly string[]>([]);
  /** Nom de la marque. */
  readonly marque = input('Atelier');
  /** Route du lien de la marque. */
  readonly accueil = input('/');
  /** Nom de la navigation pour les lecteurs d'écran. */
  readonly libelle = input('Navigation principale');
  /** Noms du bouton de la barre haute (mobile) selon qu'il ouvre ou ferme la feuille. */
  readonly libelleMenu = input('Ouvrir le menu');
  readonly libelleFermer = input('Fermer le menu');
  /** Feuille ouverte (mobile). */
  readonly ouvert = model(false);
  /** false : changements sans animation (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly idFeuille = 'ngs-sidebar-arborescente-' + compteur++;
  protected readonly etiquetteMenu = computed(() =>
    this.ouvert() ? this.libelleFermer() : this.libelleMenu(),
  );

  private readonly injecteur = inject(Injector);
  private readonly panneau = viewChild.required<ElementRef<HTMLElement>>('panneau');
  private readonly declencheur = viewChild.required<ElementRef<HTMLElement>>('declencheur');

  protected idGroupe(id: string): string {
    return `${this.idFeuille}-${id}`;
  }

  protected estDeplie(id: string): boolean {
    return this.deplies().includes(id);
  }

  protected contientActif(noeud: NoeudArbre): boolean {
    return noeud.enfants?.some((enfant) => enfant.id === this.actif()) ?? false;
  }

  protected basculerGroupe(id: string): void {
    this.deplies.update((ids) => (ids.includes(id) ? ids.filter((i) => i !== id) : [...ids, id]));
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

  /** Garde le focus dans la feuille tant qu'elle est ouverte. */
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

  protected surLien(evenement: Event, noeud: NoeudArbre): void {
    if (noeud.href === undefined) evenement.preventDefault();
    this.actif.set(noeud.id);
    this.fermer();
  }
}
