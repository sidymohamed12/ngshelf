import { NgTemplateOutlet } from '@angular/common';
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
  numberAttribute,
  signal,
  viewChild,
} from '@angular/core';

let compteur = 0;

const REPOS = 0.5;

/** Part du chemin restant parcourue à chaque image : la molette devient fluide. */
const LISSAGE = 0.16;
/** Écart sous lequel la scène est arrivée : le calcul s'arrête. */
const ARRET = 0.0004;

function mouvementPermis(hote: HTMLElement, animations: boolean): boolean {
  if (!animations || hote.closest('.ngs-sans-animation')) return false;
  return !hote.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
}

function borner(valeur: number): number {
  return Math.min(Math.max(valeur, 0), 1);
}

/**
 * Phrase géante qui traverse l'écran sur une onde. Les lettres sont décoratives : la phrase entière est donnée
 * au titre. Mouvement coupé ou réduit : la phrase est posée sur plusieurs lignes.
 */
@Component({
  selector: 'ngs-phrase-onde',
  imports: [NgTemplateOutlet],
  templateUrl: './phrase-onde.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PhraseOndeComponent {
  readonly phrase = input.required<string>();
  readonly niveauTitre = input<1 | 2>(2);
  readonly texte = input('');
  /** Hauteur de l'onde, en centièmes de la taille du texte. */
  readonly houle = input(16, { transform: numberAttribute });
  /** Longueur de la section, en hauteurs d'écran : plus elle est grande, plus la scène est lente. */
  readonly longueur = input(4.5, { transform: numberAttribute });
  /** false : aucun mouvement (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly id = 'ngs-phrase-onde-' + compteur++;
  /** Mouvement coupé ou réduit : la section est posée à plat, sans scène épinglée. */
  protected readonly fige = signal(false);

  readonly #hote = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly #fenetre = inject(DOCUMENT).defaultView;
  #image = 0;
  #avancement = -1;

  constructor() {
    const pret = signal(false);
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const suivre = (): void => this.#suivre();
      const ajuster = (): void => {
        this.#mesurer();
        this.#suivre();
      };
      // En capture : la scène suit aussi un conteneur défilant, pas seulement la page.
      this.#fenetre?.addEventListener('scroll', suivre, { capture: true, passive: true });
      this.#fenetre?.addEventListener('resize', ajuster, { passive: true });
      const observateur =
        typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(ajuster);
      observateur?.observe(this.#hote);
      destroyRef.onDestroy(() => {
        observateur?.disconnect();
        this.#fenetre?.removeEventListener('scroll', suivre, { capture: true });
        this.#fenetre?.removeEventListener('resize', ajuster);
        if (this.#image) this.#fenetre?.cancelAnimationFrame(this.#image);
      });
      ajuster();
      pret.set(true);
    });
    effect(() => {
      const animations = this.animations();
      if (!pret()) return;
      this.fige.set(!mouvementPermis(this.#hote, animations));
      this.#suivre();
    });
  }

  #suivre(): void {
    this.#image ||= this.#fenetre?.requestAnimationFrame(() => this.#avancer()) ?? 0;
  }

  /** Pose `--p`, l'avancement de 0 à 1 dans la section ; tout le reste est du CSS. */
  #avancer(): void {
    this.#image = 0;
    const { top, height } = this.#hote.getBoundingClientRect();
    const course = height - (this.#fenetre?.innerHeight ?? 0);
    const cible = this.fige() || course <= 0 ? REPOS : borner(-top / course);
    const reste = cible - this.#avancement;
    const arrive = this.#avancement < 0 || this.fige() || Math.abs(reste) < ARRET;
    this.#avancement = arrive ? cible : this.#avancement + reste * LISSAGE;
    this.#hote.style.setProperty('--p', this.#avancement.toFixed(4));
    if (!arrive) this.#suivre();
  }

  /** Lettres par mot, avec leur place estimée dans la phrase, corrigée une fois les lettres mesurées. */
  protected readonly mots = computed(() => {
    const total = Math.max(1, this.phrase().length);
    let rang = 0;
    return this.phrase()
      .split(' ')
      .map((mot) => {
        const lettres = [...mot].map((lettre) => ({ lettre, place: (rang++ + 0.5) / total }));
        rang++;
        return lettres;
      });
  });
  private readonly ligne = viewChild.required<ElementRef<HTMLElement>>('ligne');

  #mesurer(): void {
    const ligne = this.ligne().nativeElement;
    const largeur = ligne.offsetWidth;
    if (!largeur || !this.#hote.clientWidth) return;
    this.#hote.style.setProperty('--large', (largeur / this.#hote.clientWidth).toFixed(4));
    for (const lettre of ligne.querySelectorAll<HTMLElement>('[data-lettre]')) {
      const place = (lettre.offsetLeft + lettre.offsetWidth / 2) / largeur;
      lettre.style.setProperty('--x', place.toFixed(4));
    }
  }
}
