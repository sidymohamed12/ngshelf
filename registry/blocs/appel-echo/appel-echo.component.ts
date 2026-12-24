import {
  ChangeDetectionStrategy,
  Component,
  DOCUMENT,
  DestroyRef,
  ElementRef,
  afterNextRender,
  booleanAttribute,
  effect,
  inject,
  input,
  numberAttribute,
  signal,
} from '@angular/core';

let compteur = 0;

const REPOS = 1;
/** Rangs des échos autour de la phrase : négatifs au-dessus, positifs dessous. */
const ECHOS = [-4, -3, -2, -1, 1, 2, 3, 4];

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
 * Appel à l'action dont la phrase se répète en vagues. Les échos sont décoratifs : seule la phrase est lue.
 * Mouvement coupé ou réduit : la phrase et le bouton sont posés sur la couleur.
 */
@Component({
  selector: 'ngs-appel-echo',
  templateUrl: './appel-echo.component.html',
  /*STYLE*/
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppelEchoComponent {
  readonly titre = input.required<string>();
  readonly niveauTitre = input<1 | 2>(2);
  readonly texte = input('');
  readonly action = input.required<string>();
  readonly lien = input('/');
  protected readonly echos = ECHOS;
  /** Longueur de la section, en hauteurs d'écran : plus elle est grande, plus la scène est lente. */
  readonly longueur = input(3.5, { transform: numberAttribute });
  /** false : aucun mouvement (aussi : .ngs-sans-animation sur un parent, ou mouvement réduit). */
  readonly animations = input(true, { transform: booleanAttribute });

  protected readonly id = 'ngs-appel-echo-' + compteur++;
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
        this.#suivre();
      };
      // En capture : la scène suit aussi un conteneur défilant, pas seulement la page.
      this.#fenetre?.addEventListener('scroll', suivre, { capture: true, passive: true });
      this.#fenetre?.addEventListener('resize', ajuster, { passive: true });
      destroyRef.onDestroy(() => {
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
}
