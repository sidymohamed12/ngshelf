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
  output,
  signal,
  untracked,
} from '@angular/core';

export interface Maillon {
  readonly libelle: string;
  readonly lien: string;
}

interface MaillonPose extends Maillon {
  readonly present: boolean;
  /** Attente avant de bouger, en rangs. */
  readonly tour: number;
}

const SORTIE_MS = 460;
const DECALAGE_MS = 70;

function mouvementPermis(hote: HTMLElement, animations: boolean): boolean {
  if (!animations || hote.closest('.ngs-sans-animation')) return false;
  return !hote.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
}

/**
 * Fil d'Ariane dont les maillons entrent et sortent quand `chemin` change. Mouvement coupé ou réduit : il change
 * d'un coup.
 */
@Component({
  selector: 'ngs-fil-ariane-glissant',
  templateUrl: './fil-ariane-glissant.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FilArianeGlissantComponent {
  readonly chemin = input.required<readonly Maillon[]>();
  readonly libelle = input('Fil d’Ariane');
  /** false : aucun mouvement (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });
  readonly suivre = output<Maillon>();

  protected readonly poses = signal<readonly MaillonPose[]>([]);
  readonly #hote = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly #injecteur = inject(Injector);
  #minuterie: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    let premier = true;
    effect(() => {
      const chemin = this.chemin();
      untracked(() => this.#poser(chemin, premier));
      premier = false;
    });
    inject(DestroyRef).onDestroy(() => clearTimeout(this.#minuterie));
  }

  #poser(chemin: readonly Maillon[], direct: boolean): void {
    clearTimeout(this.#minuterie);
    const entiers = chemin.map((maillon) => ({ ...maillon, present: true, tour: 0 }));
    const avant = this.poses().filter(({ present }) => present);
    if (direct || !mouvementPermis(this.#hote, this.animations())) return this.poses.set(entiers);
    const commun = chemin.findIndex(({ lien }, rang) => lien !== avant[rang]?.lien);
    const debut = commun < 0 ? chemin.length : commun;
    if (avant.length > debut) return this.#retirer(avant, debut, chemin);
    // Les nouveaux maillons sont d'abord posés rentrés, puis sortent.
    this.poses.set(
      entiers.map((un, rang) => ({
        ...un,
        present: rang < debut,
        tour: Math.max(rang - debut, 0),
      })),
    );
    afterNextRender(
      () => {
        void this.#hote.offsetWidth;
        this.poses.update((poses) => poses.map((un) => ({ ...un, present: true })));
      },
      { injector: this.#injecteur },
    );
  }

  /** Rentre les maillons en trop, le dernier d'abord, puis pose la suite. */
  #retirer(avant: readonly MaillonPose[], debut: number, chemin: readonly Maillon[]): void {
    const dernier = avant.length - 1;
    this.poses.set(
      avant.map((un, rang) => ({
        ...un,
        present: rang < debut,
        tour: rang < debut ? 0 : dernier - rang,
      })),
    );
    this.#minuterie = setTimeout(
      () => {
        this.poses.update((poses) => poses.slice(0, debut));
        if (chemin.length > debut) this.#poser(chemin, false);
      },
      SORTIE_MS + (dernier - debut) * DECALAGE_MS,
    );
  }
}
