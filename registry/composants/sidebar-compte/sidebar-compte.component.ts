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
  output,
  viewChild,
} from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

export interface ElementCompte {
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

export interface UtilisateurCompte {
  readonly nom: string;
  readonly role: string;
  /** Initiales de l'avatar ; calculées depuis le nom si absentes. */
  readonly initiales?: string;
}

const NOMBRE_INITIALES = 2;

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
function initialesDe(nom: string): string {
  return nom
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, NOMBRE_INITIALES)
    .map((mot) => mot.charAt(0).toUpperCase())
    .join('');
}

/**
 * Sidebar de compte : en-tête de profil, navigation, puis pied avec l'espace de travail et la
 * déconnexion ; sous 48 rem, l'avatar de la barre haute ouvre le même contenu en tiroir plein écran.
 */
@Component({
  selector: 'ngs-sidebar-compte',
  imports: [NgTemplateOutlet, RouterLink, RouterLinkActive],
  templateUrl: './sidebar-compte.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SidebarCompteComponent {
  /** Éléments du menu : { libelle, icone, route? | href?, badge? }. */
  readonly elements = input.required<readonly ElementCompte[]>();
  /** Personne connectée : { nom, role, initiales? }. */
  readonly utilisateur = input.required<UtilisateurCompte>();
  /** Index de l'élément actif (suivi tout seul pour les éléments à `route`). */
  readonly actif = model(0);
  /** Nom de l'espace de travail affiché dans le pied. */
  readonly espace = input('Espace personnel');
  /** Nom de la marque. */
  readonly marque = input('Atelier');
  /** Route du lien de la marque. */
  readonly accueil = input('/');
  /** Nom de la navigation pour les lecteurs d'écran. */
  readonly libelle = input('Navigation principale');
  /** Noms du bouton avatar (mobile) selon qu'il ouvre ou ferme le tiroir. */
  readonly libelleMenu = input('Ouvrir le menu du compte');
  readonly libelleFermer = input('Fermer le menu du compte');
  /** Texte du bouton de déconnexion. */
  readonly libelleDeconnexion = input('Se déconnecter');
  /** Tiroir ouvert (mobile). */
  readonly ouvert = model(false);
  /** false : changements sans animation (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });
  /** Émis au clic sur le bouton de déconnexion. */
  readonly deconnexion = output<void>();

  protected readonly initiales = computed(
    () => this.utilisateur().initiales ?? initialesDe(this.utilisateur().nom),
  );
  protected readonly indexActif = computed(() =>
    Math.min(Math.max(0, Math.round(this.actif())), Math.max(0, this.elements().length - 1)),
  );
  protected readonly etiquetteMenu = computed(() =>
    this.ouvert() ? this.libelleFermer() : this.libelleMenu(),
  );

  protected readonly idFeuille = 'ngs-sidebar-compte-' + compteur++;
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

  protected surLien(evenement: Event, element: ElementCompte, index: number): void {
    if (element.href === undefined) evenement.preventDefault();
    this.actif.set(index);
    this.fermer();
  }

  protected surDeconnexion(): void {
    this.deconnexion.emit();
    this.fermer();
  }
}
