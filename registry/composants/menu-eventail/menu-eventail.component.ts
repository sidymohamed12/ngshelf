import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  afterNextRender,
  booleanAttribute,
  computed,
  inject,
  input,
  model,
  numberAttribute,
  output,
  viewChild,
  viewChildren,
} from '@angular/core';

export interface ActionEventail {
  readonly libelle: string;
  /** Attribut `d` d'une icône tracée, sur une grille de 24. */
  readonly trace: string;
}

let compteur = 0;

const PAS_PX = 56;
const RETARD_MS = 34;

/**
 * Bouton d'actions dont le menu s'ouvre en éventail le long d'une courbe, libellés toujours visibles. C'est
 * un vrai menu : flèches, Début, Fin, Échap, et le focus revient au bouton. Il s'ouvre vers le haut :
 * laissez-lui la place. Mouvement coupé ou réduit : les actions apparaissent en place.
 */
@Component({
  selector: 'ngs-menu-eventail',
  templateUrl: './menu-eventail.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MenuEventailComponent {
  /** Nom du bouton pour les lecteurs d'écran. */
  readonly libelle = input.required<string>();
  /** Deux à six actions, de la plus proche du bouton à la plus lointaine. */
  readonly actions = input.required<readonly ActionEventail[]>();
  /** Courbure de l'éventail ; 0 : une colonne droite. */
  readonly courbure = input(5, { transform: numberAttribute });
  /** Vrai quand le menu est ouvert, à liaison bidirectionnelle `[(ouvert)]`. */
  readonly ouvert = model(false);
  /** Émis avec le rang de l'action choisie. */
  readonly choisie = output<number>();
  /** false : aucun mouvement (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly id = 'ngs-menu-eventail-' + compteur++;
  protected readonly places = computed(() => {
    const dernier = this.actions().length - 1;
    return this.actions().map((action, i) => ({
      ...action,
      x: -(i * i) * this.courbure() * 0.8,
      y: -(i + 1) * PAS_PX - 12,
      angle: -i * this.courbure() * 0.42,
      retard: i * RETARD_MS,
      retour: (dernier - i) * RETARD_MS * 0.6,
    }));
  });

  private readonly bouton = viewChild.required<ElementRef<HTMLButtonElement>>('bouton');
  private readonly elements = viewChildren<ElementRef<HTMLButtonElement>>('element');
  readonly #hote = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly #injector = inject(Injector);

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const document = this.#hote.ownerDocument;
      const dehors = (evenement: Event): void => {
        if (!this.#hote.contains(evenement.target as Node)) this.ouvert.set(false);
      };
      document.addEventListener('pointerdown', dehors);
      destroyRef.onDestroy(() => document.removeEventListener('pointerdown', dehors));
    });
  }

  protected basculer(evenement: MouseEvent): void {
    this.ouvert.update((ouvert) => !ouvert);
    // Au clavier (detail vaut 0), le focus entre dans le menu.
    if (this.ouvert() && evenement.detail === 0) this.#viser(0);
  }

  protected choisir(rang: number): void {
    this.choisie.emit(rang);
    this.#fermer();
  }

  protected clavier(evenement: KeyboardEvent): void {
    if (evenement.key === 'Tab') {
      this.ouvert.set(false);
      return;
    }
    if (evenement.key === 'Escape' && this.ouvert()) {
      evenement.stopPropagation();
      this.#fermer();
      return;
    }
    const dernier = this.actions().length - 1;
    const rang = this.elements().findIndex(
      ({ nativeElement }) => nativeElement === this.#hote.ownerDocument.activeElement,
    );
    const rangs: Record<string, number> = {
      // Le menu monte : la flèche du haut éloigne du bouton.
      ArrowUp: rang === dernier ? 0 : rang + 1,
      ArrowDown: rang <= 0 ? dernier : rang - 1,
      Home: 0,
      End: dernier,
    };
    const suivant = rangs[evenement.key];
    if (suivant === undefined) return;
    evenement.preventDefault();
    this.ouvert.set(true);
    this.#viser(suivant);
  }

  #fermer(): void {
    this.ouvert.set(false);
    this.bouton().nativeElement.focus();
  }

  /** Après le rendu : un élément encore caché refuse le focus. */
  #viser(rang: number): void {
    afterNextRender(() => this.elements()[rang]?.nativeElement.focus(), {
      injector: this.#injector,
    });
  }
}
