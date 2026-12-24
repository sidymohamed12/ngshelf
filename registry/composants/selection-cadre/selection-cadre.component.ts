import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  booleanAttribute,
  effect,
  inject,
  input,
  model,
  signal,
  untracked,
  viewChild,
} from '@angular/core';

export interface ChoixCadre {
  readonly valeur: string;
  readonly nom: string;
  readonly detail?: string;
}

let compteur = 0;

/**
 * Groupe de boutons radio natifs, au clic ou aux flèches. Mouvement coupé ou réduit : le cadre se pose d'un coup.
 */
@Component({
  selector: 'ngs-selection-cadre',
  templateUrl: './selection-cadre.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SelectionCadreComponent {
  readonly libelle = input.required<string>();
  readonly choix = input.required<readonly ChoixCadre[]>();
  /** Valeur choisie, à liaison bidirectionnelle `[(valeur)]`. */
  readonly valeur = model('');
  /** false : aucun mouvement (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly id = 'ngs-selection-cadre-' + compteur++;
  /** Place du cadre ; absente tant que rien n'est choisi. */
  protected readonly place = signal<{ x: number; y: number; l: number; h: number } | null>(null);
  private readonly grille = viewChild.required<ElementRef<HTMLElement>>('grille');

  constructor() {
    const pret = signal(false);
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      pret.set(true);
      if (typeof ResizeObserver === 'undefined') return;
      const observateur = new ResizeObserver(() => this.#mesurer());
      observateur.observe(this.grille().nativeElement);
      destroyRef.onDestroy(() => observateur.disconnect());
    });
    effect(() => {
      this.choix();
      this.valeur();
      if (pret()) untracked(() => this.#mesurer());
    });
  }

  #mesurer(): void {
    const rang = this.choix().findIndex(({ valeur }) => valeur === this.valeur());
    const tuile = this.grille().nativeElement.querySelectorAll<HTMLElement>('label')[rang];
    this.place.set(
      tuile
        ? { x: tuile.offsetLeft, y: tuile.offsetTop, l: tuile.offsetWidth, h: tuile.offsetHeight }
        : null,
    );
  }
}
