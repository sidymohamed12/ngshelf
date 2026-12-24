import { NgTemplateOutlet } from '@angular/common';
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

export interface ImageManifeste {
  readonly image: string;
  /** Ce que montre l'image, lu à sa place dans la phrase ; vide si elle est décorative. */
  readonly description: string;
}

/** Bandes, en haut et en bas de l'écran, où les mots sont déjà sortis ou pas encore entrés. */
const MARGES = '-9% 0px -12% 0px';

function mouvementPermis(hote: HTMLElement, animations: boolean): boolean {
  if (!animations || hote.closest('.ngs-sans-animation')) return false;
  return !hote.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
}

/**
 * Grande phrase dont chaque mot, et chaque image, entre par le bas de l'écran et sort par le haut, dans les
 * deux sens. Mouvement coupé ou réduit, ou sans script : la phrase est entière.
 */
@Component({
  selector: 'ngs-manifeste-images',
  imports: [NgTemplateOutlet],
  templateUrl: './manifeste-images.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ManifesteImagesComponent {
  readonly morceaux = input.required<readonly (string | ImageManifeste)[]>();
  readonly niveauTitre = input<1 | 2>(2);
  /** false : aucun mouvement (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly suite = computed(() =>
    this.morceaux().flatMap((morceau): readonly { mot: string; image?: ImageManifeste }[] =>
      typeof morceau === 'string'
        ? morceau.split(' ').map((mot) => ({ mot }))
        : [{ mot: '', image: morceau }],
    ),
  );
  private readonly pieces = viewChildren<ElementRef<HTMLElement>>('piece');

  constructor() {
    const hote = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const pret = signal(false);
    afterNextRender(() => pret.set(true));
    effect((nettoyer) => {
      const pieces = this.pieces().map(({ nativeElement }) => nativeElement);
      const animations = this.animations();
      if (!pret() || typeof IntersectionObserver === 'undefined') return;
      if (!mouvementPermis(hote, animations)) {
        for (const piece of pieces) piece.removeAttribute('data-etat');
        return;
      }
      const observateur = new IntersectionObserver((entrees) => this.#suivre(entrees), {
        rootMargin: MARGES,
      });
      for (const piece of pieces) observateur.observe(piece);
      nettoyer(() => observateur.disconnect());
    });
  }

  #suivre(entrees: readonly IntersectionObserverEntry[]): void {
    entrees.forEach(({ target, isIntersecting, boundingClientRect, rootBounds }, i) => {
      const piece = target as HTMLElement;
      const dehors = boundingClientRect.top < (rootBounds?.top ?? 0) + 1 ? 'apres' : 'avant';
      piece.style.setProperty('--r', String(i));
      piece.dataset['etat'] = isIntersecting ? 'ici' : dehors;
    });
  }
}
