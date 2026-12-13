import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  booleanAttribute,
  computed,
  input,
  model,
  viewChildren,
} from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

export interface LienRail {
  /** Identifiant stable : sert d'élément actif. */
  readonly id: string;
  readonly libelle: string;
  /** Route Angular : le lien devient un RouterLink et s'active tout seul. */
  readonly route?: string;
  /** Adresse d'un lien ordinaire (ignorée si `route` est donnée). */
  readonly href?: string;
  /** Pastille de comptage ; masquée à 0. */
  readonly badge?: number;
}

export interface SectionRail {
  readonly id: string;
  readonly libelle: string;
  /** Tracé SVG (attribut d, grille 24 × 24, trait) de l'icône du rail. */
  readonly icone: string;
  /** Pastille de comptage sur l'icône ; masquée à 0. */
  readonly badge?: number;
  readonly liens: readonly LienRail[];
}

let compteur = 0;

/**
 * Sidebar à double rail : un rail d'icônes (les sections) et un second panneau qui liste les liens de la
 * section choisie ; sous 48 rem, le rail devient une barre du bas et le panneau une feuille posée dessus.
 */
@Component({
  selector: 'ngs-sidebar-double-rail',
  imports: [NgTemplateOutlet, RouterLink, RouterLinkActive],
  templateUrl: './sidebar-double-rail.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SidebarDoubleRailComponent {
  /** Sections du rail : { id, libelle, icone, badge?, liens: [{ id, libelle, route? | href?, badge? }] }. */
  readonly sections = input.required<readonly SectionRail[]>();
  /** Index de la section affichée dans le second panneau. */
  readonly section = model(0);
  /** Identifiant du lien actif (suivi tout seul pour les liens à `route`). */
  readonly actif = model('');
  /** Nom de la marque (au-dessus du rail, au bureau). */
  readonly marque = input('Atelier');
  /** Route du lien de la marque. */
  readonly accueil = input('/');
  /** Nom du rail de sections pour les lecteurs d'écran. */
  readonly libelle = input('Sections');
  /** Début du nom du panneau de liens : « Liens de <section> ». */
  readonly libellePanneau = input('Liens de');
  /** Feuille de liens ouverte (mobile). */
  readonly ouvert = model(false);
  /** false : changements sans animation (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly idPanneau = 'ngs-sidebar-double-rail-' + compteur++;
  protected readonly indexSection = computed(() =>
    Math.min(Math.max(0, Math.round(this.section())), Math.max(0, this.sections().length - 1)),
  );
  protected readonly courante = computed(() => this.sections()[this.indexSection()]);
  protected readonly etiquettePanneau = computed(() =>
    `${this.libellePanneau()} ${this.courante()?.libelle ?? ''}`.trim(),
  );

  private readonly boutons = viewChildren<ElementRef<HTMLElement>>('boutonRail');

  /** Choisit une section ; sur mobile, la même section touchée deux fois referme la feuille. */
  protected choisir(index: number): void {
    const dejaOuverte = this.ouvert() && index === this.indexSection();
    this.section.set(index);
    this.ouvert.set(!dejaOuverte);
  }

  protected fermer(): void {
    if (!this.ouvert()) return;
    this.ouvert.set(false);
    this.boutons()[this.indexSection()]?.nativeElement.focus();
  }

  protected surActivation(id: string, actif: boolean): void {
    if (actif) this.actif.set(id);
  }

  protected surLien(evenement: Event, lien: LienRail): void {
    if (lien.href === undefined) evenement.preventDefault();
    this.actif.set(lien.id);
    this.ouvert.set(false);
  }

  protected surRoute(): void {
    this.ouvert.set(false);
  }
}
