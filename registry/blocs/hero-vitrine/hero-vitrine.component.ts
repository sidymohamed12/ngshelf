import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  afterNextRender,
  booleanAttribute,
  effect,
  inject,
  input,
  model,
  signal,
  untracked,
  viewChildren,
} from '@angular/core';

export interface VueVitrine {
  readonly nom: string;
  readonly texte: string;
  readonly image: string;
  readonly href: string;
}

let compteur = 0;

const DUREE_MS = 1050;
const COURBE = 'cubic-bezier(.72, 0, .16, 1)';

function mouvementPermis(hote: HTMLElement, animations: boolean): boolean {
  if (!animations || hote.closest('.ngs-sans-animation')) return false;
  return !hote.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
}

/**
 * Hero à plusieurs vues. La vue choisie s'ouvre depuis sa vignette par-dessus l'ancienne. Mouvement coupé ou
 * réduit : les vues se remplacent d'un coup.
 */
@Component({
  selector: 'ngs-hero-vitrine',
  templateUrl: './hero-vitrine.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HeroVitrineComponent {
  readonly titre = input.required<string>();
  readonly niveauTitre = input<1 | 2>(1);
  readonly vues = input.required<readonly VueVitrine[]>();
  readonly libelleAction = input('Découvrir');
  /** Rang de la vue montrée, à liaison bidirectionnelle `[(actif)]`. */
  readonly actif = model(0);
  /** false : aucun mouvement (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly id = 'ngs-hero-vitrine-' + compteur++;
  /** Vue montrée et vue qu'elle remplace, qui joue sa sortie. */
  protected readonly etat = signal<{ ici: number; sorti: number }>({ ici: 0, sorti: -1 });
  readonly #hote = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly plans = viewChildren<ElementRef<HTMLElement>>('plan');
  private readonly vignettes = viewChildren<ElementRef<HTMLElement>>('vignette');
  #ouverture: Animation | undefined;

  constructor() {
    const injector = inject(Injector);
    let premier = true;
    effect(() => {
      const ici = Math.min(Math.max(this.actif(), 0), this.vues().length - 1);
      const { ici: sorti } = untracked(this.etat);
      if (ici === sorti) {
        premier = false;
        return;
      }
      this.etat.set({ ici, sorti: premier ? -1 : sorti });
      if (!premier) afterNextRender(() => this.#ouvrir(ici), { injector });
      premier = false;
    });
    inject(DestroyRef).onDestroy(() => this.#ouverture?.cancel());
  }

  protected etatDe(rang: number): 'ici' | 'sorti' | 'attente' {
    const { ici, sorti } = this.etat();
    if (rang === ici) return 'ici';
    return rang === sorti ? 'sorti' : 'attente';
  }

  /** La vue s'ouvre depuis la place de sa vignette. */
  #ouvrir(rang: number): void {
    this.#ouverture?.cancel();
    const plan = this.plans()[rang]?.nativeElement;
    const depart = this.vignettes()[rang]?.nativeElement.getBoundingClientRect();
    if (!plan?.animate || !depart || !mouvementPermis(this.#hote, this.animations())) return;
    const cadre = plan.getBoundingClientRect();
    const bords = [
      depart.top - cadre.top,
      cadre.right - depart.right,
      cadre.bottom - depart.bottom,
      depart.left - cadre.left,
    ].map((bord) => `${Math.max(0, bord)}px`);
    const options = { duration: DUREE_MS, easing: COURBE };
    this.#ouverture = plan.animate(
      { clipPath: [`inset(${bords.join(' ')} round 10px)`, 'inset(0px 0px 0px 0px round 0px)'] },
      options,
    );
    plan.firstElementChild?.animate({ scale: ['1.4', '1'] }, options);
  }
}
