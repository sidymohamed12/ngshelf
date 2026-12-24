import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  booleanAttribute,
  effect,
  inject,
  input,
  signal,
  viewChildren,
} from '@angular/core';

export interface EtapeSuivie {
  readonly titre: string;
  readonly texte: string;
  readonly image: string;
}

let compteur = 0;

/** Bande étroite au milieu de l'écran : une seule étape la touche à la fois. */
const MILIEU = '-48% 0px -48% 0px';

/**
 * Étapes suivies par une fenêtre fixe. Sur petit écran, chaque étape porte sa photo. Mouvement coupé ou réduit :
 * les photos se remplacent d'un coup.
 */
@Component({
  selector: 'ngs-fonctionnalites-suivies',
  templateUrl: './fonctionnalites-suivies.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FonctionnalitesSuiviesComponent {
  readonly titre = input.required<string>();
  readonly niveauTitre = input<1 | 2>(2);
  readonly texte = input('');
  readonly etapes = input.required<readonly EtapeSuivie[]>();
  /** false : aucun mouvement (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly id = 'ngs-fonctionnalites-suivies-' + compteur++;
  protected readonly lue = signal({ ici: 0, sorti: -1 });
  readonly #hote = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  /** Vue remise à son départ : elle entre au rendu suivant. */
  readonly #amorce = signal(-1);
  readonly #injecteur = inject(Injector);
  private readonly blocs = viewChildren<ElementRef<HTMLElement>>('bloc');

  constructor() {
    const pret = signal(false);
    afterNextRender(() => pret.set(true));
    effect((nettoyer) => {
      const blocs = this.blocs().map(({ nativeElement }) => nativeElement);
      if (!pret() || typeof IntersectionObserver === 'undefined') return;
      const observateur = new IntersectionObserver(
        (entrees) => {
          const visible = entrees.filter(({ isIntersecting }) => isIntersecting).at(-1);
          if (visible) this.#lire(blocs.indexOf(visible.target as HTMLElement));
        },
        { rootMargin: MILIEU },
      );
      blocs.forEach((bloc) => observateur.observe(bloc));
      nettoyer(() => observateur.disconnect());
    });
  }

  #lire(ici: number): void {
    if (ici === this.lue().ici) return;
    this.lue.update((lue) => ({ ici, sorti: lue.ici }));
    this.#amorcer(ici);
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

  protected etatDe(rang: number): 'ici' | 'sorti' | 'attente' {
    const { ici, sorti } = this.lue();
    if (rang === ici) return rang === this.#amorce() ? 'attente' : 'ici';
    return rang === sorti ? 'sorti' : 'attente';
  }
}
