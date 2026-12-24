import {
  ChangeDetectionStrategy,
  Component,
  DOCUMENT,
  DestroyRef,
  ElementRef,
  afterNextRender,
  booleanAttribute,
  computed,
  inject,
  input,
  signal,
  viewChildren,
} from '@angular/core';

export interface DateFrise {
  readonly annee: number;
  readonly titre: string;
  readonly texte: string;
  readonly image?: string;
  /** Ce que montre l'image ; vide si elle est décorative. */
  readonly description?: string;
}

let compteur = 0;

/** Hauteur de l'écran, en part, où un récit devient le récit en cours. */
const REPERE = 0.5;

/**
 * Récits datés qui défilent à côté d'une année géante. L'année géante est décorative : chaque récit porte sa
 * date en texte. Sous 56 rem, elle colle en haut de l'écran. Mouvement coupé ou réduit : les chiffres changent
 * sans rouler.
 */
@Component({
  selector: 'ngs-frise-annees',
  templateUrl: './frise-annees.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FriseAnneesComponent {
  readonly titre = input.required<string>();
  readonly niveauTitre = input<1 | 2>(2);
  readonly texte = input('');
  /** Récits, dans l'ordre. */
  readonly dates = input.required<readonly DateFrise[]>();
  /** false : aucun mouvement (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly id = 'ngs-frise-annees-' + compteur++;
  protected readonly rouleau = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
  protected readonly rang = signal(0);
  protected readonly chiffres = computed(() => {
    const annee = this.dates()[Math.min(this.rang(), this.dates().length - 1)]?.annee ?? 0;
    return [...String(annee).padStart(4, '0')].map(Number);
  });

  private readonly recits = viewChildren<ElementRef<HTMLElement>>('recit');

  constructor() {
    const document = inject(DOCUMENT);
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const suivre = (): void => this.#suivre(document.defaultView?.innerHeight ?? 0);
      // En capture : la frise suit aussi un conteneur défilant, pas seulement la page.
      document.addEventListener('scroll', suivre, { capture: true, passive: true });
      document.defaultView?.addEventListener('resize', suivre, { passive: true });
      destroyRef.onDestroy(() => {
        document.removeEventListener('scroll', suivre, { capture: true });
        document.defaultView?.removeEventListener('resize', suivre);
      });
      suivre();
    });
  }

  /** Le récit en cours est le dernier dont le haut a passé le repère. */
  #suivre(ecran: number): void {
    const passes = this.recits().filter(
      ({ nativeElement }) => nativeElement.getBoundingClientRect().top < ecran * REPERE,
    );
    this.rang.set(Math.max(0, passes.length - 1));
  }
}
