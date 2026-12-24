import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterNextRender,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  signal,
  viewChildren,
} from '@angular/core';

export interface ChiffreRouleau {
  /** Déjà écrite : « 1 280 », « 98 % ». */
  readonly valeur: string;
  readonly libelle: string;
}

let compteur = 0;

const CHIFFRES = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

function mouvementPermis(hote: HTMLElement, animations: boolean): boolean {
  if (!animations || hote.closest('.ngs-sans-animation')) return false;
  return !hote.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
}

/**
 * Lignes de chiffres au compteur. Sans script, les chiffres sont déjà en place. Mouvement coupé ou réduit : ils
 * le restent.
 */
@Component({
  selector: 'ngs-chiffres-rouleaux',
  templateUrl: './chiffres-rouleaux.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChiffresRouleauxComponent {
  readonly titre = input.required<string>();
  readonly niveauTitre = input<1 | 2>(2);
  readonly texte = input('');
  readonly chiffres = input.required<readonly ChiffreRouleau[]>();
  /** false : aucun mouvement (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly id = 'ngs-chiffres-rouleaux-' + compteur++;
  protected readonly dix = CHIFFRES;
  protected readonly lignes = computed(() =>
    this.chiffres().map(({ valeur, libelle }) => {
      const signes = [...valeur];
      return {
        valeur,
        libelle,
        signes: signes.map((signe, rang) => ({
          signe: /\s/.test(signe) ? '\u00a0' : signe,
          chiffre: /\d/.test(signe) ? Number(signe) : null,
          retard: signes.length - 1 - rang,
        })),
      };
    }),
  );
  readonly #hote = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly rangees = viewChildren<ElementRef<HTMLElement>>('rangee');
  protected readonly vides = signal<ReadonlySet<number>>(new Set());

  constructor() {
    const pret = signal(false);
    afterNextRender(() => pret.set(true));
    effect((nettoyer) => {
      const rangees = this.rangees().map(({ nativeElement }) => nativeElement);
      const joue = pret() && mouvementPermis(this.#hote, this.animations());
      if (!joue || typeof IntersectionObserver === 'undefined') return this.vides.set(new Set());
      const observateur = new IntersectionObserver(
        (entrees) =>
          this.vides.update((avant) => {
            const vides = new Set(avant);
            for (const { target, isIntersecting } of entrees) {
              const rang = rangees.indexOf(target as HTMLElement);
              if (isIntersecting) vides.delete(rang);
              else vides.add(rang);
            }
            return vides;
          }),
        { rootMargin: '-8% 0px -14% 0px', threshold: 0.2 },
      );
      rangees.forEach((rangee) => observateur.observe(rangee));
      nettoyer(() => observateur.disconnect());
    });
  }
}
