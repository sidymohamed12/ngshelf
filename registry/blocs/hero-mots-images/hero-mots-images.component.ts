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
} from '@angular/core';

export interface PhotoMot {
  readonly src: string;
  readonly alt: string;
}

let compteur = 0;

const MARQUE = '{}';

function mouvementPermis(hote: HTMLElement, animations: boolean): boolean {
  if (!animations || hote.closest('.ngs-sans-animation')) return false;
  return !hote.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
}

/**
 * Hero dont le titre porte des photos, à la place de chaque `{}`. Mouvement coupé ou réduit : tout est posé.
 */
@Component({
  selector: 'ngs-hero-mots-images',
  imports: [NgTemplateOutlet],
  templateUrl: './hero-mots-images.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HeroMotsImagesComponent {
  /** Titre ; chaque `{}` y devient une photo. */
  readonly titre = input.required<string>();
  readonly niveauTitre = input<1 | 2>(2);
  readonly texte = input('');
  readonly images = input.required<readonly PhotoMot[]>();
  readonly action = input('');
  readonly lien = input('/');
  /** false : aucun mouvement (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly id = 'ngs-hero-mots-images-' + compteur++;
  protected readonly morceaux = computed(() => {
    let photo = 0;
    return this.titre()
      .split(/\s+/)
      .map((mot, rang) => ({
        rang,
        mot,
        image: mot === MARQUE ? this.images()[photo++] : undefined,
      }))
      .filter(({ mot, image }) => mot !== MARQUE || image);
  });
  /** Hors de l'écran : la scène est repliée, prête à rejouer son entrée. */
  protected readonly cache = signal(false);
  readonly #hote = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  constructor() {
    const pret = signal(false);
    afterNextRender(() => pret.set(true));
    effect((nettoyer) => {
      const joue = pret() && mouvementPermis(this.#hote, this.animations());
      if (!joue || typeof IntersectionObserver === 'undefined') return this.cache.set(false);
      const observateur = new IntersectionObserver(
        (entrees) => this.cache.set(!entrees.at(-1)?.isIntersecting),
        // Le bloc joue quand il atteint la moitié centrale de l'écran, pas dès que son bord dépasse.
        { root: this.#hote.ownerDocument, rootMargin: '-25% 0px' },
      );
      observateur.observe(this.#hote);
      nettoyer(() => observateur.disconnect());
    });
  }

  readonly #entree = afterNextRender(() => {
    if (!mouvementPermis(this.#hote, this.animations())) return;
    this.#hote.querySelectorAll('[data-mot]').forEach((mot, rang) =>
      mot.animate?.([{ transform: 'translateY(110%)' }, { transform: 'none' }], {
        duration: 900,
        delay: rang * 60,
        easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
        fill: 'backwards',
      }),
    );
    this.#hote.querySelectorAll('[data-photo]').forEach((photo, rang) =>
      photo.animate?.([{ width: '0' }, {}], {
        duration: 1000,
        delay: 520 + rang * 160,
        easing: 'cubic-bezier(0.65, 0, 0.15, 1)',
        fill: 'backwards',
      }),
    );
  });
}
