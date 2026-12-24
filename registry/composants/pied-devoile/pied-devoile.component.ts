import {
  ChangeDetectionStrategy,
  Component,
  DOCUMENT,
  DestroyRef,
  ElementRef,
  afterNextRender,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';

export interface ColonneDevoilee {
  readonly titre: string;
  readonly liens: readonly { readonly libelle: string; readonly href: string }[];
}

function mouvementPermis(hote: HTMLElement, animations: boolean): boolean {
  if (!animations || hote.closest('.ngs-sans-animation')) return false;
  return !hote.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
}

/**
 * Pied de page découvert par la page qui se lève. Posez-le juste après le contenu. Mouvement coupé ou réduit,
 * ou sans script : il est posé normalement en bas de page.
 */
@Component({
  selector: 'ngs-pied-devoile',
  templateUrl: './pied-devoile.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PiedDevoileComponent {
  readonly marque = input.required<string>();
  readonly phrase = input('');
  readonly colonnes = input.required<readonly ColonneDevoilee[]>();
  readonly mentions = input('');
  /** false : aucun mouvement (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly lettres = computed(() => [...this.marque()]);
  readonly #hote = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly #fenetre = inject(DOCUMENT).defaultView;
  #image = 0;

  constructor() {
    const pret = signal(false);
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const suivre = (): void => this.#suivre();
      // En capture : le pied suit aussi un conteneur défilant, pas seulement la page.
      this.#fenetre?.addEventListener('scroll', suivre, { capture: true, passive: true });
      this.#fenetre?.addEventListener('resize', suivre, { passive: true });
      destroyRef.onDestroy(() => {
        this.#fenetre?.removeEventListener('scroll', suivre, { capture: true });
        this.#fenetre?.removeEventListener('resize', suivre);
        if (this.#image) this.#fenetre?.cancelAnimationFrame(this.#image);
      });
      pret.set(true);
    });
    effect(() => {
      this.animations();
      if (pret()) this.#suivre();
    });
  }

  #suivre(): void {
    this.#image ||= this.#fenetre?.requestAnimationFrame(() => this.#poser()) ?? 0;
  }

  /** `--p` : part du pied de page déjà découverte, de 0 à 1. */
  #poser(): void {
    this.#image = 0;
    const { top, height } = this.#hote.getBoundingClientRect();
    const ecran = this.#fenetre?.innerHeight ?? 0;
    const permis = mouvementPermis(this.#hote, this.animations()) && height > 0;
    const part = permis ? Math.min(Math.max((ecran - top) / Math.min(height, ecran), 0), 1) : 1;
    this.#hote.style.setProperty('--p', part.toFixed(4));
  }
}
