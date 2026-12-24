import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  model,
  signal,
  untracked,
} from '@angular/core';

export interface ProjetPlanche {
  readonly titre: string;
  readonly detail: string;
  readonly image: string;
  readonly lien: string;
}

/**
 * Portfolio d'une page. Flèches du clavier dans la liste des projets, ou glissé du doigt sur la photo. Mouvement
 * coupé ou réduit : les projets se remplacent d'un coup.
 */
@Component({
  selector: 'ngs-portfolio-planches',
  templateUrl: './portfolio-planches.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PortfolioPlanchesComponent {
  readonly auteur = input.required<string>();
  readonly metier = input('');
  readonly contact = input('');
  readonly projets = input.required<readonly ProjetPlanche[]>();
  /** Rang du projet affiché, à liaison bidirectionnelle `[(actif)]`. */
  readonly actif = model(0);
  /** false : aucun mouvement (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly sens = signal(1);
  protected readonly courant = computed(() => this.projets()[this.actif()]);
  protected readonly vues = computed(() =>
    this.projets().map((projet) => ({ ...projet, lettres: [...projet.titre] })),
  );
  readonly #hote = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly #sorti = signal(-1);
  /** Vue remise à son départ : elle entre au rendu suivant. */
  readonly #amorce = signal(-1);
  readonly #injecteur = inject(Injector);
  #depart: number | undefined;

  constructor() {
    let avant: number | undefined;
    effect(() => {
      const ici = this.actif();
      if (avant !== undefined && avant !== ici) {
        const total = untracked(this.projets).length;
        const pas = (ici - avant + total) % total;
        this.sens.set(pas <= total / 2 ? 1 : -1);
        this.#sorti.set(avant);
        this.#amorcer(ici);
      }
      avant = ici;
    });
  }

  protected etatDe(rang: number): 'ici' | 'sorti' | 'attente' {
    if (rang === this.actif()) return rang === this.#amorce() ? 'attente' : 'ici';
    return rang === this.#sorti() ? 'sorti' : 'attente';
  }

  /** Replace la vue d'indice `rang` à son point de départ, sans transition, avant de la faire entrer. */
  #amorcer(rang: number): void {
    this.#amorce.set(rang);
    afterNextRender(
      () => {
        // Lecture qui oblige le navigateur à poser ce départ.
        void this.#hote.offsetWidth;
        this.#amorce.set(-1);
      },
      { injector: this.#injecteur },
    );
  }

  protected tourner(pas: number): void {
    const total = this.projets().length;
    this.actif.update((actif) => (actif + pas + total) % total);
  }

  protected frapper(evenement: KeyboardEvent): void {
    const pas = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[evenement.key];
    if (!pas) return;
    evenement.preventDefault();
    this.tourner(pas);
    this.#hote
      .querySelectorAll<HTMLElement>('[data-projet]')
      [this.actif()]?.focus({ preventScroll: true });
  }

  protected poser({ clientX }: PointerEvent): void {
    this.#depart = clientX;
  }

  protected lever({ clientX }: PointerEvent): void {
    const ecart = clientX - (this.#depart ?? clientX);
    this.#depart = undefined;
    if (Math.abs(ecart) > 50) this.tourner(ecart < 0 ? 1 : -1);
  }
}
