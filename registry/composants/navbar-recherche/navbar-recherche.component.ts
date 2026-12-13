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
  Injector,
  afterNextRender,
  inject,
  signal,
  viewChild,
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
 * Navbar avec champ de recherche intégré et raccourci Ctrl K. Elle suit la largeur de son conteneur : champ dans la barre dès 48 rem, loupe en dessous.
 */
@Component({
  selector: 'ngs-navbar-recherche',
  imports: [NgTemplateOutlet, RouterLink, RouterLinkActive],
  templateUrl: './navbar-recherche.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NavbarRechercheComponent {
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
  /** Texte de la recherche, à lier avec [(valeur)]. */
  readonly valeur = model('');
  readonly placeholder = input('Rechercher');
  /** Nom du champ et du bouton qui ouvre la recherche (mobile). */
  readonly libelleRecherche = input('Rechercher');
  readonly libelleFermerRecherche = input('Fermer la recherche');
  /** Recherche validée (Entrée) : le texte saisi, sans les espaces de bord. */
  readonly rechercher = output<string>();
  protected readonly rechercheOuverte = signal(false);
  readonly #injector = inject(Injector);
  protected readonly champ = viewChild.required<ElementRef<HTMLInputElement>>('champ');

  protected readonly idPanneau = 'ngs-navbar-recherche-' + compteur++;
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
    this.rechercheOuverte.set(false);
  }

  protected surActivation(index: number, actif: boolean): void {
    if (actif) this.actif.set(index);
  }

  protected surLien(evenement: Event, lien: LienNav, index: number): void {
    if (lien.href === undefined) evenement.preventDefault();
    this.actif.set(index);
    this.fermer();
  }

  protected ouvrirRecherche(): void {
    this.ouvert.set(false);
    this.rechercheOuverte.set(true);
    afterNextRender(() => this.champ().nativeElement.focus(), { injector: this.#injector });
  }

  protected fermerRecherche(): void {
    this.rechercheOuverte.set(false);
  }

  protected saisie(evenement: Event): void {
    this.valeur.set((evenement.target as HTMLInputElement).value);
  }

  protected soumettre(evenement: Event): void {
    evenement.preventDefault();
    const texte = this.valeur().trim();
    if (texte) this.rechercher.emit(texte);
  }

  @HostListener('document:keydown', ['$event'])
  protected surClavier(evenement: KeyboardEvent): void {
    if ((evenement.ctrlKey || evenement.metaKey) && evenement.key.toLowerCase() === 'k') {
      evenement.preventDefault();
      this.ouvrirRecherche();
    }
  }
}
