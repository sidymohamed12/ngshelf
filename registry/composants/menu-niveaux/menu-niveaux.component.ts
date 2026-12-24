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
  output,
  signal,
  viewChild,
} from '@angular/core';

export interface EntreeNiveau {
  readonly libelle: string;
  /** Sous-menu ; sans lui, l'entrée se choisit. */
  readonly enfants?: readonly EntreeNiveau[];
}

let compteur = 0;

/**
 * Menu d'actions à deux niveaux. Échap remonte d'un niveau, puis ferme. Mouvement coupé ou réduit : les listes se
 * remplacent d'un coup.
 */
@Component({
  selector: 'ngs-menu-niveaux',
  templateUrl: './menu-niveaux.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MenuNiveauxComponent {
  readonly libelle = input.required<string>();
  readonly entrees = input.required<readonly EntreeNiveau[]>();
  /** false : aucun mouvement (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });
  readonly choisir = output<string>();

  protected readonly id = 'ngs-menu-niveaux-' + compteur++;
  protected readonly ouvert = signal(false);
  /** Rang de l'entrée dont le sous-menu est ouvert ; -1 au premier niveau. */
  protected readonly niveau = signal(-1);
  protected readonly hauteur = signal<number | null>(null);
  protected readonly sousMenus = computed(() =>
    this.entrees().flatMap(({ libelle, enfants }, rang) =>
      enfants ? [{ libelle, enfants, rang }] : [],
    ),
  );
  readonly #hote = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly #injecteur = inject(Injector);
  private readonly bouton = viewChild.required<ElementRef<HTMLElement>>('bouton');

  protected basculer(): void {
    if (this.ouvert()) return this.#fermer();
    this.niveau.set(-1);
    this.ouvert.set(true);
    this.#viser(0);
  }

  protected toucher({ libelle, enfants }: EntreeNiveau, rang: number): void {
    if (enfants) {
      this.niveau.set(rang);
      return this.#viser(0);
    }
    this.choisir.emit(libelle);
    this.#fermer();
  }

  protected remonter(): void {
    const rang = this.niveau();
    this.niveau.set(-1);
    this.#viser(rang);
  }

  protected quitter({ relatedTarget }: FocusEvent): void {
    if (!this.#hote.contains(relatedTarget as Node | null)) this.ouvert.set(false);
  }

  protected frapper(evenement: KeyboardEvent): void {
    if (!this.ouvert()) return;
    const { key } = evenement;
    if (key === 'Escape' || (key === 'ArrowLeft' && this.niveau() >= 0)) {
      evenement.preventDefault();
      return this.niveau() >= 0 ? this.remonter() : this.#fermer();
    }
    const pas = { ArrowDown: 1, ArrowUp: -1 }[key];
    if (!pas) return;
    evenement.preventDefault();
    const boutons = this.#boutons();
    const ici = boutons.indexOf(this.#hote.ownerDocument.activeElement as HTMLElement);
    boutons[(ici + pas + boutons.length) % boutons.length]?.focus();
  }

  #boutons(): HTMLElement[] {
    return [...this.#hote.querySelectorAll<HTMLElement>('ul:not([inert]) button')];
  }

  #fermer(): void {
    this.ouvert.set(false);
    this.bouton().nativeElement.focus({ preventScroll: true });
  }

  /** Après le rendu : la liste visée donne sa hauteur au panneau et prend le focus. */
  #viser(rang: number): void {
    const viser = (): void => {
      const liste = this.#hote.querySelector<HTMLElement>('ul:not([inert])');
      if (liste) this.hauteur.set(liste.offsetHeight);
      this.#boutons()[rang]?.focus({ preventScroll: true });
    };
    afterNextRender(viser, { injector: this.#injecteur });
  }
}
